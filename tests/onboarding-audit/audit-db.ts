/**
 * Minimal in-memory Drizzle stand-in for the onboarding/guest audit tests.
 * Supports select/insert/update/delete with equality + IN filters, returning,
 * for("update"), onConflictDoUpdate, count(*), and serialized transactions
 * with rollback. Test-only; not a database.
 */
import { getTableColumns, getTableName } from "drizzle-orm"

export type Row = Record<string, unknown>
export type Tables = Record<string, Row[]>

type Cond =
  | { kind: "eq"; col: string; value: unknown }
  | { kind: "in"; col: string; values: unknown[] }
  | { kind: "and"; parts: Cond[] }
  | { kind: "or"; parts: Cond[] }
  | { kind: "true" }

function isColumn(x: unknown): x is { name: string; table: unknown } {
  return Boolean(x && typeof x === "object" && "name" in (x as object) && "table" in (x as object))
}

function parseCond(node: unknown): Cond {
  if (!node || typeof node !== "object") return { kind: "true" }
  const chunks = (node as { queryChunks?: unknown[] }).queryChunks
  if (!Array.isArray(chunks)) return { kind: "true" }
  const parts: Cond[] = []
  let pendingCol: string | null = null
  let pendingOp: "eq" | "in" | null = null
  let joinOp: "and" | "or" = "and"
  for (const chunk of chunks) {
    if (chunk == null) continue
    const name = (chunk as { constructor?: { name?: string } }).constructor?.name
    if (name === "StringChunk") {
      const text = ((chunk as { value: string[] }).value ?? []).join("").toLowerCase()
      if (/\bin\b/.test(text)) pendingOp = "in"
      else if (text.includes("=")) pendingOp = "eq"
      if (/\bor\b/.test(text)) joinOp = "or"
      continue
    }
    if (isColumn(chunk)) {
      pendingCol = chunk.name
      continue
    }
    if (name === "SQL") {
      parts.push(parseCond(chunk))
      continue
    }
    if (Array.isArray(chunk)) {
      if (pendingCol && pendingOp === "in") {
        parts.push({
          kind: "in",
          col: pendingCol,
          values: chunk.map((c) => (c && typeof c === "object" && "value" in c ? (c as { value: unknown }).value : c)),
        })
      }
      pendingCol = null
      pendingOp = null
      continue
    }
    if (typeof chunk === "object" && "value" in (chunk as object)) {
      if (pendingCol) parts.push({ kind: "eq", col: pendingCol, value: (chunk as { value: unknown }).value })
      pendingCol = null
      pendingOp = null
      continue
    }
    if (typeof chunk !== "object" && pendingCol) {
      parts.push({ kind: "eq", col: pendingCol, value: chunk })
      pendingCol = null
      pendingOp = null
    }
  }
  if (parts.length === 0) return { kind: "true" }
  if (parts.length === 1) return parts[0]!
  return { kind: joinOp, parts }
}

function columnMaps(table: unknown) {
  const cols = getTableColumns(table as never) as Record<string, { name: string; default?: unknown; hasDefault?: boolean; defaultFn?: unknown }>
  const dbToKey: Record<string, string> = {}
  for (const [key, col] of Object.entries(cols)) dbToKey[col.name] = key
  return { cols, dbToKey }
}

function matches(row: Row, cond: Cond, dbToKey: Record<string, string>): boolean {
  const get = (col: string) => row[dbToKey[col] ?? col]
  switch (cond.kind) {
    case "true":
      return true
    case "eq":
      return get(cond.col) === cond.value
    case "in":
      return cond.values.includes(get(cond.col))
    case "and":
      return cond.parts.every((p) => matches(row, p, dbToKey))
    case "or":
      return cond.parts.some((p) => matches(row, p, dbToKey))
  }
}

const clone = <T,>(v: T): T => structuredClone(v)

export function createAuditDb(tables: Tables, opts: { serializeTransactions?: boolean } = { serializeTransactions: true }) {
  let chain: Promise<unknown> = Promise.resolve()
  const log: string[] = []

  const rowsOf = (table: unknown): Row[] => {
    const name = getTableName(table as never)
    if (!tables[name]) tables[name] = []
    return tables[name]!
  }

  const api = {
    log,
    select(projection?: Record<string, unknown>) {
      return {
        from(table: unknown) {
          const { dbToKey } = columnMaps(table)
          let cond: Cond = { kind: "true" }
          let lim: number | undefined
          const run = () => {
            const found = rowsOf(table).filter((r) => matches(r, cond, dbToKey))
            const sliced = lim === undefined ? found : found.slice(0, lim)
            if (!projection) return sliced.map(clone)
            const keys = Object.keys(projection)
            const isCount = keys.length === 1 && !isColumn(projection[keys[0]!])
            if (isCount) return [{ [keys[0]!]: sliced.length }]
            return sliced.map((row) => {
              const out: Row = {}
              for (const key of keys) {
                const col = projection[key]
                const dbName = isColumn(col) ? col.name : key
                out[key] = clone(row[dbToKey[dbName] ?? key] ?? null)
              }
              return out
            })
          }
          const c: Record<string, unknown> = {
            where(w: unknown) {
              cond = parseCond(w)
              return c
            },
            innerJoin() {
              return c
            },
            orderBy() {
              return c
            },
            limit(n: number) {
              lim = n
              return c
            },
            for() {
              return Promise.resolve(run())
            },
            then(res: (v: Row[]) => unknown, rej?: (e: unknown) => unknown) {
              return Promise.resolve().then(run).then(res, rej)
            },
          }
          return c
        },
      }
    },
    insert(table: unknown) {
      const name = getTableName(table as never)
      const { cols } = columnMaps(table)
      return {
        values(input: Row | Row[]) {
          const list = Array.isArray(input) ? input : [input]
          let conflict: { set: Row } | null = null
          const run = () => {
            const out: Row[] = []
            for (const raw of list) {
              const row: Row = {}
              for (const [key, col] of Object.entries(cols)) {
                if (raw[key] !== undefined) row[key] = clone(raw[key])
                else if (typeof col.defaultFn === "function") row[key] = (col.defaultFn as () => unknown)()
                else if (col.default !== undefined && typeof col.default !== "object") row[key] = col.default
                else if (col.default !== undefined && (col.default as { queryChunks?: unknown })?.queryChunks === undefined && !(col.default instanceof Date) === false) row[key] = clone(col.default)
                else row[key] = raw[key] ?? null
              }
              if (name === "guest_ip_turns" && conflict) {
                const existing = rowsOf(table).find((r) => r.ipHash === row.ipHash && r.utcDay === row.utcDay)
                if (existing) {
                  existing.turns = Number(existing.turns ?? 0) + 1
                  out.push(clone(existing))
                  continue
                }
              }
              rowsOf(table).push(row)
              log.push(`insert ${name}`)
              out.push(clone(row))
            }
            return out
          }
          const c = {
            returning: () => Promise.resolve().then(run),
            onConflictDoUpdate(cfg: { set: Row }) {
              conflict = cfg
              return Promise.resolve().then(run)
            },
            then(res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) {
              return Promise.resolve().then(run).then(res, rej)
            },
          }
          return c
        },
      }
    },
    update(table: unknown) {
      const name = getTableName(table as never)
      const { dbToKey } = columnMaps(table)
      return {
        set(data: Row) {
          let cond: Cond = { kind: "true" }
          const run = () => {
            const hit = rowsOf(table).filter((r) => matches(r, cond, dbToKey))
            for (const row of hit) {
              for (const [k, v] of Object.entries(data)) if (v !== undefined) row[k] = clone(v)
            }
            log.push(`update ${name} (${hit.length})`)
            return hit.map(clone)
          }
          const c = {
            where(w: unknown) {
              cond = parseCond(w)
              return c
            },
            returning: () => Promise.resolve().then(run),
            then(res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) {
              return Promise.resolve().then(run).then(res, rej)
            },
          }
          return c
        },
      }
    },
    delete(table: unknown) {
      const name = getTableName(table as never)
      const { dbToKey } = columnMaps(table)
      let cond: Cond = { kind: "true" }
      const run = () => {
        const all = rowsOf(table)
        const keep = all.filter((r) => !matches(r, cond, dbToKey))
        const removed = all.length - keep.length
        tables[name] = keep
        log.push(`delete ${name} (${removed})`)
        return []
      }
      const c = {
        where(w: unknown) {
          cond = parseCond(w)
          return c
        },
        returning: () => Promise.resolve().then(run),
        then(res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) {
          return Promise.resolve().then(run).then(res, rej)
        },
      }
      return c
    },
    async execute() {
      return { rows: [] }
    },
    async transaction<T>(run: (tx: unknown) => Promise<T>): Promise<T> {
      const body = async () => {
        const snapshot = clone(tables)
        try {
          return await run(api)
        } catch (err) {
          for (const k of Object.keys(tables)) delete tables[k]
          Object.assign(tables, snapshot)
          throw err
        }
      }
      if (opts.serializeTransactions === false) return body()
      const next = chain.then(body, body)
      chain = next.catch(() => undefined)
      return next
    },
  }
  return api
}
