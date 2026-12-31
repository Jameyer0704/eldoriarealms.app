/**
 * SQLite-backed stand-in for the Postgres database, used only by the dev harness.
 *
 * Drizzle's pg-proxy driver hands us the generated Postgres SQL and params; we
 * translate the small Postgres dialect subset the app uses and run it on
 * node:sqlite (built into Node 22+, no install). Rows are returned as arrays in
 * select order, which is what pg-proxy expects.
 */
import { DatabaseSync } from "node:sqlite"
import { drizzle } from "drizzle-orm/pg-proxy"
import { getTableConfig, PgTable } from "drizzle-orm/pg-core"
import { is, SQL } from "drizzle-orm"
import * as schema from "@/lib/db/schema"

type Row = unknown[]

const ISO_NOW = "strftime('%Y-%m-%d %H:%M:%f','now')"

function q(id: string) {
  return '"' + id.replace(/"/g, '""') + '"'
}

function literal(v: unknown): string {
  if (v === null || v === undefined) return "NULL"
  if (typeof v === "number") return String(v)
  if (typeof v === "boolean") return v ? "1" : "0"
  if (v instanceof Date) return "'" + v.toISOString() + "'"
  if (typeof v === "object") return "'" + JSON.stringify(v).replace(/'/g, "''") + "'"
  return "'" + String(v).replace(/'/g, "''") + "'"
}

function sqliteType(pgType: string): string {
  const t = pgType.toLowerCase()
  if (t.startsWith("int") || t.startsWith("bigint") || t.startsWith("smallint") || t.startsWith("serial")) return "INTEGER"
  if (t.startsWith("bool")) return "INTEGER"
  if (t.startsWith("real") || t.startsWith("double") || t.startsWith("numeric") || t.startsWith("decimal")) return "REAL"
  return "TEXT"
}

/** Extra uniqueness that lives only in SQL migrations, not in the drizzle schema. */
const EXTRA_DDL = [
  'CREATE UNIQUE INDEX IF NOT EXISTS harness_rate_limits_pk ON "rate_limits" ("key", "window_start")',
]

export function buildSchemaDdl(): string[] {
  const out: string[] = []
  for (const value of Object.values(schema)) {
    if (!is(value, PgTable)) continue
    const cfg = getTableConfig(value as PgTable)
    const cols: string[] = []
    for (const col of cfg.columns) {
      let def = q(col.name) + " " + sqliteType(col.getSQLType())
      if (col.primary) def += " PRIMARY KEY"
      if (col.notNull && !col.primary) def += " NOT NULL"
      if (col.isUnique) def += " UNIQUE"
      if (col.hasDefault && col.default !== undefined) {
        const d = col.default
        if (is(d, SQL)) {
          const text = ((d as SQL).queryChunks ?? [])
            .map((c: unknown) => (c && typeof c === "object" && "value" in (c as object) ? String((c as { value: unknown }).value) : ""))
            .join("")
            .trim()
          if (/^now\(\)$/i.test(text)) def += " DEFAULT (" + ISO_NOW + ")"
          else if (text) def += " DEFAULT (" + translateSql(text) + ")"
        } else {
          def += " DEFAULT " + literal(d)
        }
      }
      cols.push(def)
    }
    for (const pk of cfg.primaryKeys) cols.push("PRIMARY KEY (" + pk.columns.map((c) => q(c.name)).join(", ") + ")")
    for (const u of cfg.uniqueConstraints) cols.push("UNIQUE (" + u.columns.map((c) => q(c.name)).join(", ") + ")")
    out.push("CREATE TABLE IF NOT EXISTS " + q(cfg.name) + " (" + cols.join(", ") + ")")
  }
  return [...out, ...EXTRA_DDL]
}

/** Split SQL into code and quoted-string segments so rewrites skip literals. */
function mapCode(sqlText: string, fn: (code: string) => string): string {
  let result = ""
  let i = 0
  let code = ""
  while (i < sqlText.length) {
    const ch = sqlText[i]
    if (ch === "'") {
      result += fn(code)
      code = ""
      let j = i + 1
      while (j < sqlText.length) {
        if (sqlText[j] === "'" && sqlText[j + 1] === "'") {
          j += 2
          continue
        }
        if (sqlText[j] === "'") break
        j++
      }
      result += sqlText.slice(i, j + 1)
      i = j + 1
      continue
    }
    code += ch
    i++
  }
  return result + fn(code)
}

export function translateSql(sqlText: string): string {
  return mapCode(sqlText, (code) =>
    code
      .replace(/::\s*[a-zA-Z_][a-zA-Z0-9_]*(?:\s*\[\])?/g, "")
      .replace(/\bnow\(\)/gi, "CURRENT_TIMESTAMP")
      .replace(/\bILIKE\b/g, "LIKE")
      .replace(/\s+FOR\s+(UPDATE|SHARE|NO KEY UPDATE|KEY SHARE)(\s+(NOWAIT|SKIP LOCKED))?/gi, "")
      .replace(/\$(\d+)/g, "?$1"),
  )
}

function splitTopLevel(list: string): string[] {
  const parts: string[] = []
  let depth = 0
  let cur = ""
  let inStr = false
  for (let i = 0; i < list.length; i++) {
    const ch = list[i]
    if (inStr) {
      cur += ch
      if (ch === "'") {
        if (list[i + 1] === "'") {
          cur += "'"
          i++
        } else inStr = false
      }
      continue
    }
    if (ch === "'") inStr = true
    else if (ch === "(") depth++
    else if (ch === ")") depth--
    if (ch === "," && depth === 0) {
      parts.push(cur.trim())
      cur = ""
      continue
    }
    cur += ch
  }
  if (cur.trim()) parts.push(cur.trim())
  return parts
}

/** SQLite has no DEFAULT keyword inside VALUES; substitute the column default. */
function rewriteInsertDefaults(sqlite: DatabaseSync, sqlText: string): string {
  const m = /^\s*insert\s+into\s+"?([\w]+)"?\s*\(([^)]*)\)\s*values\s*/i.exec(sqlText)
  if (!m || !/\bdefault\b/i.test(sqlText)) return sqlText
  const table = m[1]
  const columns = splitTopLevel(m[2]).map((c) => c.replace(/"/g, "").trim())
  const defaults = new Map<string, string>()
  try {
    const info = sqlite.prepare("PRAGMA table_info(" + q(table) + ")").all() as { name: string; dflt_value: string | null }[]
    for (const c of info) defaults.set(c.name, c.dflt_value ?? "NULL")
  } catch {
    return sqlText
  }
  const rest = sqlText.slice(m[0].length)
  // Find the end of the VALUES tuples (before RETURNING / ON CONFLICT / end).
  let depth = 0
  let inStr = false
  let end = rest.length
  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i]
    if (inStr) {
      if (ch === "'") {
        if (rest[i + 1] === "'") i++
        else inStr = false
      }
      continue
    }
    if (ch === "'") inStr = true
    else if (ch === "(") depth++
    else if (ch === ")") {
      depth--
      if (depth === 0) {
        const after = rest.slice(i + 1)
        const next = /^\s*,\s*\(/.exec(after)
        if (!next) {
          end = i + 1
          break
        }
      }
    }
  }
  const valuesPart = rest.slice(0, end)
  const tail = rest.slice(end)
  const tuples: string[] = []
  let d = 0
  let start = -1
  inStr = false
  for (let i = 0; i < valuesPart.length; i++) {
    const ch = valuesPart[i]
    if (inStr) {
      if (ch === "'") {
        if (valuesPart[i + 1] === "'") i++
        else inStr = false
      }
      continue
    }
    if (ch === "'") inStr = true
    else if (ch === "(") {
      if (d === 0) start = i + 1
      d++
    } else if (ch === ")") {
      d--
      if (d === 0) tuples.push(valuesPart.slice(start, i))
    }
  }
  const rebuilt = tuples.map((t) => {
    const vals = splitTopLevel(t).map((v, idx) =>
      /^default$/i.test(v) ? (defaults.get(columns[idx]) ?? "NULL") : v,
    )
    return "(" + vals.join(", ") + ")"
  })
  return sqlText.slice(0, m[0].length) + rebuilt.join(", ") + tail
}

function parseJson(v: unknown): unknown {
  if (v === null || v === undefined) return null
  if (typeof v !== "string") return v
  try {
    return JSON.parse(v)
  } catch {
    return v
  }
}

function pgPathToSqlite(path: unknown): string[] {
  const s = String(path ?? "")
  const inner = s.replace(/^\{/, "").replace(/\}$/, "")
  return inner ? inner.split(",").map((p) => p.replace(/^"|"$/g, "")) : []
}

function setPath(root: unknown, path: string[], value: unknown, createMissing: boolean): unknown {
  if (path.length === 0) return value
  let base: Record<string, unknown> | unknown[]
  if (root && typeof root === "object") base = root as Record<string, unknown>
  else base = {}
  let node: Record<string, unknown> | unknown[] = base
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i]
    const child = (node as Record<string, unknown>)[key]
    if (child && typeof child === "object") node = child as Record<string, unknown>
    else if (createMissing) {
      const fresh: Record<string, unknown> = {}
      ;(node as Record<string, unknown>)[key] = fresh
      node = fresh
    } else return base
  }
  const last = path[path.length - 1]
  if ((node as Record<string, unknown>)[last] === undefined && !createMissing) return base
  ;(node as Record<string, unknown>)[last] = value
  return base
}

function registerFunctions(db: DatabaseSync) {
  db.function("jsonb_set", { varargs: true }, (...args: unknown[]) => {
    const [target, path, newValue, create] = args
    const createMissing = create === undefined || create === null ? true : Boolean(create)
    const root = parseJson(target) ?? {}
    const value = parseJson(newValue)
    return JSON.stringify(setPath(structuredClone(root), pgPathToSqlite(path), value, createMissing))
  })
  const pathGet = (target: unknown, path: unknown) => {
    let node: unknown = parseJson(target)
    for (const key of pgPathToSqlite(path)) {
      if (node === null || node === undefined) return undefined
      if (Array.isArray(node)) node = node[Number(key)]
      else if (typeof node === "object") node = (node as Record<string, unknown>)[key]
      else return undefined
    }
    return node
  }
  db.function("harness_json_path", (target: unknown, path: unknown) => {
    const v = pathGet(target, path)
    if (v === undefined || v === null) return null
    return typeof v === "object" ? JSON.stringify(v) : typeof v === "string" ? JSON.stringify(v) : String(v)
  })
  db.function("harness_json_path_text", (target: unknown, path: unknown) => {
    const v = pathGet(target, path)
    if (v === undefined || v === null) return null
    return typeof v === "object" ? JSON.stringify(v) : String(v)
  })
  db.function("jsonb_typeof", (v: unknown) => {
    const j = parseJson(v)
    if (j === null || j === undefined) return null
    if (Array.isArray(j)) return "array"
    if (typeof j === "object") return "object"
    if (typeof j === "number") return "number"
    if (typeof j === "boolean") return "boolean"
    return "string"
  })
  db.function("octet_length", (v: unknown) => (v === null || v === undefined ? null : Buffer.byteLength(String(v), "utf8")))
  db.function("greatest", { varargs: true }, (...args: unknown[]) => {
    const vals = args.filter((a) => a !== null && a !== undefined) as (number | string)[]
    if (!vals.length) return null
    return vals.reduce((a, b) => (a > b ? a : b))
  })
  db.function("least", { varargs: true }, (...args: unknown[]) => {
    const vals = args.filter((a) => a !== null && a !== undefined) as (number | string)[]
    if (!vals.length) return null
    return vals.reduce((a, b) => (a < b ? a : b))
  })
}

/** Postgres timestamp (no tz) text, UTC wall clock, as drizzle sends ISO UTC. */
function pgTimestamp(d: Date): string {
  return d.toISOString().replace("T", " ").replace("Z", "")
}

function bindValue(v: unknown, sqlText = ""): null | number | bigint | string | Uint8Array {
  if (v === null || v === undefined) return null
  if (typeof v === "boolean") return v ? 1 : 0
  if (v instanceof Date) return pgTimestamp(v)
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(v)) {
    // jsonb text such as lastTurn.capturedAt is stored as ISO. Rewriting that
    // string to a Postgres timestamp makes `->>'capturedAt' = $stamp` miss.
    if (/->>?|#>>?/.test(sqlText)) return v
    return v.replace("T", " ").replace("Z", "")
  }
  if (typeof v === "number" || typeof v === "bigint" || typeof v === "string") return v
  if (v instanceof Uint8Array) return v
  return JSON.stringify(v)
}

export type HarnessSqlite = DatabaseSync

export function openHarnessSqlite(path = ":memory:"): DatabaseSync {
  const sqlite = new DatabaseSync(path)
  sqlite.exec("PRAGMA journal_mode = WAL")
  registerFunctions(sqlite)
  for (const ddl of buildSchemaDdl()) sqlite.exec(ddl)
  return sqlite
}


/** "table.column" -> declared Postgres type (lowercased). */
let columnTypes: Map<string, string> | null = null
function pgTypeOf(table: string | null, column: string | null): string | undefined {
  if (!table || !column) return undefined
  if (!columnTypes) {
    columnTypes = new Map()
    for (const value of Object.values(schema)) {
      if (!is(value, PgTable)) continue
      const cfg = getTableConfig(value as PgTable)
      for (const col of cfg.columns) columnTypes.set(cfg.name + "." + col.name, col.getSQLType().toLowerCase())
    }
  }
  return columnTypes.get(table + "." + column)
}

const PG_TS = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/

/**
 * node-postgres returns booleans as booleans and timestamps (no tz) as a Date
 * built from the stored wall-clock in local time. Mirror that so drizzle's
 * decoders behave as they do against Postgres.
 */
function normalizeRows(sqlite: DatabaseSync, sqlText: string, rows: Row[], typings?: unknown[]): Row[] {
  if (!rows.length) return rows
  let meta: { column: string | null; table: string | null }[] = []
  try {
    meta = sqlite.prepare(sqlText).columns() as typeof meta
  } catch {
    meta = []
  }
  return rows.map((row) =>
    row.map((v, i) => {
      if (v === null || v === undefined) return v
      if (typeof v === "bigint") v = Number(v)
      const m = meta[i]
      const pgType = pgTypeOf(m?.table ?? null, m?.column ?? null)
      const typing = Array.isArray(typings) ? typings[i] : undefined
      if (pgType?.startsWith("bool") || typing === "boolean") {
        if (v === 0 || v === 1) return v === 1
        if (v === "0" || v === "1") return v === "1"
      }
      return v
    }),
  )
}


/** Rewrite Postgres `expr #> '{a,b}'` / `#>>` into harness_json_path(expr, '{a,b}'). */
function rewriteJsonPathOps(sqlText: string): string {
  let out = sqlText
  for (let guard = 0; guard < 50; guard++) {
    let idx = -1
    let inStr = false
    for (let i = 0; i < out.length; i++) {
      const ch = out[i]
      if (ch === "'") inStr = !inStr
      if (!inStr && ch === "#" && out[i + 1] === ">") {
        idx = i
        break
      }
    }
    if (idx < 0) return out
    const textOp = out[idx + 2] === ">"
    const opLen = textOp ? 3 : 2
    // left operand: scan back over whitespace, then a balanced group / identifier / literal
    let j = idx - 1
    while (j >= 0 && /\s/.test(out[j])) j--
    let start = j
    if (out[j] === ")") {
      let depth = 0
      for (; j >= 0; j--) {
        if (out[j] === ")") depth++
        else if (out[j] === "(") {
          depth--
          if (depth === 0) break
        }
      }
      start = j
      // include function name before the parenthesis
      let k = start - 1
      while (k >= 0 && /[\w.]/.test(out[k])) k--
      start = k + 1
    } else {
      while (start >= 0 && /[\w."]/.test(out[start])) start--
      start++
    }
    const left = out.slice(start, idx).trim()
    // right operand
    let r = idx + opLen
    while (r < out.length && /\s/.test(out[r])) r++
    let rEnd = r
    if (out[r] === "'") {
      rEnd = out.indexOf("'", r + 1) + 1
    } else {
      while (rEnd < out.length && /[\w$?]/.test(out[rEnd])) rEnd++
    }
    const right = out.slice(r, rEnd)
    out = out.slice(0, start) + (textOp ? "harness_json_path_text(" : "harness_json_path(") + left + ", " + right + ")" + out.slice(rEnd)
  }
  return out
}

function runStatement(sqlite: DatabaseSync, pgSql: string, params: unknown[]): { rows: Row[]; rowCount: number } {
  let text = rewriteJsonPathOps(translateSql(pgSql))
  text = rewriteInsertDefaults(sqlite, text)
  const stmt = sqlite.prepare(text)
  stmt.setReturnArrays(true)
  const bound = params.map((value) => bindValue(value, pgSql))
  const returnsRows = /^\s*(select|with)\b/i.test(text) || /\breturning\b/i.test(text)
  if (returnsRows) {
    const rows = stmt.all(...bound) as unknown as Row[]
    return { rows, rowCount: rows.length }
  }
  const res = stmt.run(...bound)
  return { rows: [], rowCount: Number(res.changes ?? 0) }
}

export type HarnessDb = ReturnType<typeof drizzle<typeof schema>> & {
  $sqlite: DatabaseSync
}

export function createHarnessDb(path = ":memory:"): HarnessDb {
  const sqlite = openHarnessSqlite(path)
  const db = drizzle(async (sqlText, params, method, typings) => {
    try {
      const { rows } = runStatement(sqlite, sqlText, params)
      const normalized = normalizeRows(sqlite, sqlText, rows, typings)
      if (method === "execute") {
        // Raw db.execute() callers read rows as objects (node-postgres shape).
        let names: string[] = []
        try {
          names = (sqlite.prepare(translateSql(sqlText)).columns() as { name: string }[]).map((c) => c.name)
        } catch {
          names = []
        }
        return {
          rows: normalized.map((row) => {
            const o: Record<string, unknown> = {}
            row.forEach((v, i) => {
              o[names[i] ?? String(i)] = v
            })
            return o
          }),
        }
      }
      return { rows: normalized }
    } catch (err) {
      const e = err as Error & { query?: string }
      e.message = e.message + " [dev-harness sql: " + sqlText.slice(0, 300) + "]"
      throw e
    }
  }, { schema }) as HarnessDb

  // pg-proxy has no transactions; run them on the single SQLite connection.
  let depth = 0
  let chain: Promise<unknown> = Promise.resolve()
  const session = (db as unknown as { session: { transaction: unknown } }).session
  const runTx = async (fn: (tx: unknown) => Promise<unknown>, tx: unknown) => {
    const savepoint = "harness_sp_" + depth
    sqlite.exec(depth === 0 ? "BEGIN" : "SAVEPOINT " + savepoint)
    depth++
    try {
      const result = await fn(tx)
      depth--
      sqlite.exec(depth === 0 ? "COMMIT" : "RELEASE " + savepoint)
      return result
    } catch (err) {
      depth--
      sqlite.exec(depth === 0 ? "ROLLBACK" : "ROLLBACK TO " + savepoint)
      throw err
    }
  }
  session.transaction = (fn: (tx: unknown) => Promise<unknown>) => {
    // Serialize top-level transactions so concurrent requests don't interleave BEGIN.
    const run = chain.then(async () => {
      const tx = Object.create(db) as Record<string, unknown>
      tx.transaction = (inner: (t: unknown) => Promise<unknown>) => runTx(inner, tx)
      tx.rollback = () => {
        throw new Error("Rollback")
      }
      return runTx(fn, tx)
    })
    chain = run.catch(() => undefined)
    return run
  }
  db.$sqlite = sqlite
  return db
}
