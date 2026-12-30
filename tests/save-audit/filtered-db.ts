/* eslint-disable @typescript-eslint/no-explicit-any */
// Save-audit-only DB double: evaluates WHERE filters and stores inserts/deletes.
// No shared helper or product code is modified. Unsupported SQL throws.
import { Column, Param, SQL, StringChunk, getTableColumns, is } from "drizzle-orm"
import { getTableName } from "drizzle-orm/table"

export type Row = Record<string, any>
type Entry = Map<object, Row>
type Token =
  | { kind: "text"; value: string }
  | { kind: "column"; column: any }
  | { kind: "value"; value: any }

export function createFilteredDb() {
  const tables = new Map<object, Row[]>()
  let seq = 0
  let hook: null | ((table: object) => void | Promise<void>) = null

  const rows = (table: object): Row[] => {
    if (!tables.has(table)) tables.set(table, [])
    return tables.get(table)!
  }

  function sqlText(value: unknown): string {
    if (!is(value, SQL)) return ""
    return value.queryChunks
      .map((c: any) => (is(c, StringChunk) ? c.value.join("") : sqlText(c)))
      .join("")
  }

  function tokenize(value: any, out: Token[] = []): Token[] {
    if (is(value, SQL)) {
      for (const c of value.queryChunks) tokenize(c, out)
    } else if (is(value, StringChunk)) {
      const parts = value.value.join("").match(/lower|trim|and|or|in|[()=,]|<>/gi) ?? []
      const rest = value.value.join("").replace(/lower|trim|and|or|in|[()=,\s]/gi, "")
      if (rest) throw new Error("Unsupported test SQL: " + value.value.join(""))
      for (const p of parts) out.push({ kind: "text", value: p.toLowerCase() })
    } else if (is(value, Column)) {
      out.push({ kind: "column", column: value })
    } else if (is(value, Param)) {
      out.push({ kind: "value", value: value.value })
    } else if (Array.isArray(value)) {
      out.push({
        kind: "value",
        value: value.map((v) => (is(v, Param) ? v.value : v)),
      })
    } else {
      if (value !== null && typeof value === "object") throw new Error("Unsupported test SQL token")
      out.push({ kind: "value", value })
    }
    return out
  }

  function columnValue(entry: Entry, table: object, column: any): any {
    const row = entry.get(column.table) ?? entry.get(table)
    if (!row) return undefined
    const cols = getTableColumns(column.table)
    for (const [key, col] of Object.entries(cols)) {
      if ((col as any).name === column.name) return row[key]
    }
    return row[column.name]
  }

  function matches(cond: unknown, entry: Entry, table: object): boolean {
    if (cond === undefined) return true
    const ts = tokenize(cond)
    let i = 0
    const peek = () => ts[i]
    const takeText = (v: string) => {
      const t = ts[i]
      if (t?.kind === "text" && t.value === v) {
        i++
        return true
      }
      return false
    }
    const need = (v: string) => {
      if (!takeText(v)) throw new Error("Unexpected test SQL, expected " + v)
    }
    function operand(): any {
      if (takeText("lower")) {
        need("(")
        need("trim")
        need("(")
        const v = operand()
        need(")")
        need(")")
        return String(v ?? "").trim().toLowerCase()
      }
      const t = ts[i++]
      if (!t) throw new Error("Unexpected end of test SQL")
      if (t.kind === "column") return columnValue(entry, table, t.column)
      if (t.kind === "value") return t.value
      throw new Error("Unexpected test SQL token " + t.value)
    }
    function atom(): boolean {
      if (takeText("(")) {
        const v = or()
        need(")")
        return v
      }
      const left = operand()
      if (takeText("=")) return left === operand()
      if (takeText("in")) {
        const v = operand()
        if (!Array.isArray(v)) throw new Error("Expected IN list")
        return v.includes(left)
      }
      const t = peek()
      throw new Error("Unsupported test SQL operator " + JSON.stringify(t ?? null))
    }
    function and(): boolean {
      let v = atom()
      while (takeText("and")) {
        const right = atom()
        v = v && right
      }
      return v
    }
    function or(): boolean {
      let v = and()
      while (takeText("or")) {
        const right = and()
        v = v || right
      }
      return v
    }
    const result = or()
    if (i !== ts.length) throw new Error("Unconsumed test SQL")
    return result
  }

  function project(entry: Entry, table: object, projection?: Row): Row {
    if (!projection) return structuredClone(entry.get(table)!)
    const out: Row = {}
    for (const [key, col] of Object.entries(projection)) {
      if (!is(col, Column)) throw new Error("Unsupported test projection " + key)
      out[key] = structuredClone(columnValue(entry, table, col))
    }
    return out
  }

  function lazy(run: () => Row[]) {
    let promise: Promise<Row[]> | undefined
    const get = () => (promise ??= Promise.resolve().then(run))
    return {
      promise: get,
      then: (a?: any, b?: any) => get().then(a, b),
      catch: (b?: any) => get().catch(b),
      finally: (fn?: any) => get().finally(fn),
    }
  }

  function sqlPosition(value: unknown): Row {
    for (const c of (value as any).queryChunks ?? []) {
      if (typeof c === "string") {
        try {
          const parsed = JSON.parse(c)
          if (parsed && typeof parsed === "object") return parsed
        } catch {
          // Not payload JSON.
        }
      }
    }
    throw new Error("Unsupported SQL update")
  }

  const db: any = {
    select(projection?: Row) {
      return {
        from(table: object) {
          const joins: { table: object; on: unknown }[] = []
          let cond: unknown
          let limit = Infinity
          const chain: any = lazy(() => {
            let entries: Entry[] = rows(table).map((r) => new Map<object, Row>([[table, r]]))
            for (const j of joins) {
              const next: Entry[] = []
              for (const e of entries) {
                for (const r of rows(j.table)) {
                  const combined = new Map(e)
                  combined.set(j.table, r)
                  if (matches(j.on, combined, table)) next.push(combined)
                }
              }
              entries = next
            }
            const result = entries
              .filter((e) => matches(cond, e, table))
              .slice(0, limit)
              .map((e) => project(e, table, projection))
            const h = hook
            if (h) {
              hook = null
              const pending = h(table)
              if (pending) throw new Error("Use synchronous audit read hooks")
            }
            return result
          })
          chain.where = (c: unknown) => ((cond = c), chain)
          chain.limit = (n: number) => ((limit = n), chain)
          chain.for = () => chain
          chain.orderBy = () => chain
          chain.innerJoin = (t: object, on: unknown) => (joins.push({ table: t, on }), chain)
          return chain
        },
      }
    },
    insert(table: object) {
      return {
        values(input: Row | Row[]) {
          let projection: Row | undefined
          const chain: any = lazy(() => {
            const inserted: Row[] = []
            for (const data of Array.isArray(input) ? input : [input]) {
              const row: Row = structuredClone(data)
              row.id ??= "save-audit-" + ++seq
              const now = new Date()
              row.created_at ??= now
              if (getTableName(table as any) === "game_sessions") row.updated_at ??= now
              if (getTableName(table as any) === "players") row.location ??= "Rivervale"
              rows(table).push(row)
              inserted.push(project(new Map<object, Row>([[table, row]]), table, projection))
            }
            return inserted
          })
          chain.returning = (p?: Row) => ((projection = p), chain)
          return chain
        },
      }
    },
    update(table: object) {
      return {
        set(data: Row) {
          return {
            where(cond: unknown) {
              let projection: Row | undefined
              const chain: any = lazy(() => {
                const updated: Row[] = []
                for (const row of rows(table)) {
                  const entry = new Map<object, Row>([[table, row]])
                  if (!matches(cond, entry, table)) continue
                  for (const [key, value] of Object.entries(data)) {
                    if (value === undefined) continue
                    if (is(value, SQL)) {
                      const text = sqlText(value)
                      if (key !== "story_memory" || !text.includes("jsonb_set") || !text.includes("{explore,world2d}")) {
                        throw new Error("Unsupported SQL update")
                      }
                      const current = row.story_memory
                      // Model the relevant Postgres cases: null, objects and non-object scalars.
                      if (Array.isArray(current)) throw new Error("Array story_memory not modeled")
                      if (current != null && typeof current !== "object") {
                        // Postgres jsonb_set on a non-object root returns the original value.
                        continue
                      }
                      const base = current ?? {}
                      const explore =
                        base.explore && typeof base.explore === "object" && !Array.isArray(base.explore)
                          ? base.explore
                          : {}
                      row.story_memory = { ...base, explore: { ...explore, world2d: sqlPosition(value) } }
                    } else {
                      row[key] = structuredClone(value)
                    }
                  }
                  updated.push(project(entry, table, projection))
                }
                return updated
              })
              chain.returning = (p?: Row) => ((projection = p), chain)
              return chain
            },
          }
        },
      }
    },
    delete(table: object) {
      return {
        where(cond: unknown) {
          const chain: any = lazy(() => {
            const all = rows(table)
            const removed = all.filter((r) => matches(cond, new Map<object, Row>([[table, r]]), table))
            tables.set(table, all.filter((r) => !removed.includes(r)))
            return structuredClone(removed)
          })
          chain.returning = () => chain
          return chain
        },
      }
    },
    async transaction(run: (tx: any) => Promise<unknown>) {
      const snapshot = new Map([...tables].map(([t, r]) => [t, structuredClone(r)]))
      try {
        return await run(db)
      } catch (error) {
        tables.clear()
        for (const [t, r] of snapshot) tables.set(t, r)
        throw error
      }
    },
  }

  return {
    db,
    rows,
    seed(table: object, row: Row) {
      rows(table).push(structuredClone(row))
      return rows(table)[rows(table).length - 1]!
    },
    reset() {
      tables.clear()
      hook = null
    },
    afterNextRead(fn: (table: object) => void) {
      hook = fn
    },
    reload() {
      for (const list of tables.values()) {
        list.forEach((row, index) => {
          const copy = structuredClone(row)
          for (const key of ["story_memory", "properties"]) {
            if (copy[key] !== undefined) copy[key] = JSON.parse(JSON.stringify(copy[key]))
          }
          list[index] = copy
        })
      }
    },
  }
}
