import { gameSessions, inventory, players } from "@/lib/db/schema"

export type MemoryRow = Record<string, unknown>

export type MemoryDbState = {
  session: MemoryRow
  player: MemoryRow
  items: MemoryRow[]
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

function tableRows(state: MemoryDbState, table: unknown): MemoryRow[] {
  if (table === gameSessions) return [state.session]
  if (table === players) return [state.player]
  if (table === inventory) return state.items
  return []
}

function isDrizzleSql(value: unknown): value is { queryChunks: unknown[] } {
  return Boolean(value && typeof value === "object" && Array.isArray((value as { queryChunks?: unknown[] }).queryChunks))
}

function evalJsonbSetSql(current: unknown, expr: { queryChunks: unknown[] }): unknown {
  const strings: string[] = []
  const params: unknown[] = []
  for (const chunk of expr.queryChunks) {
    if (chunk && typeof chunk === "object" && Array.isArray((chunk as { value?: unknown }).value)) {
      strings.push(((chunk as { value: string[] }).value).join(""))
    } else if (typeof chunk === "string") {
      params.push(chunk)
    } else if (chunk && typeof chunk === "object" && "value" in chunk && !("name" in chunk)) {
      params.push((chunk as { value: unknown }).value)
    }
  }
  const sqlText = strings.join(" ")
  const pathMatch = sqlText.match(/'\{([^}]+)\}'\s*,\s*$/) ?? sqlText.match(/'\{([^}]+)\}'(?=[^']*$)/)
  const payload = params.find((p) => typeof p === "string")
  if (!pathMatch || typeof payload !== "string") {
    return current
  }
  const path = pathMatch[1].split(",").map((seg) => seg.trim()).filter(Boolean)
  const parsed = JSON.parse(payload)
  const root: Record<string, unknown> =
    current && typeof current === "object" && !Array.isArray(current)
      ? clone(current as Record<string, unknown>)
      : {}
  let cursor: Record<string, unknown> = root
  for (let i = 0; i < path.length - 1; i++) {
    const seg = path[i]
    const next = cursor[seg]
    if (!next || typeof next !== "object" || Array.isArray(next)) {
      cursor[seg] = {}
    }
    cursor = cursor[seg] as Record<string, unknown>
  }
  cursor[path[path.length - 1]] = parsed
  return root
}

function applySet(row: MemoryRow, data: MemoryRow) {
  for (const [key, value] of Object.entries(data)) {
    if (isDrizzleSql(value)) {
      row[key] = evalJsonbSetSql(row[key], value)
    } else {
      row[key] = clone(value)
    }
  }
}

/**
 * Minimal Drizzle stand-in for action tests. Reads return clones so a
 * caller that later writes a stale snapshot can lose a concurrent patch.
 */
let txChain: Promise<unknown> = Promise.resolve()

export function createMemoryDb(state: MemoryDbState) {
  const api = {
    select: (projection?: Record<string, unknown>) => ({
      from: (table: unknown) => {
        const rows = () => {
          const source = tableRows(state, table).map(clone)
          if (!projection) return source
          return source.map((row) => {
            const picked: MemoryRow = {}
            for (const key of Object.keys(projection)) {
              const column = projection[key] as { name?: string } | string | undefined
              const columnName =
                typeof column === "string"
                  ? column
                  : column && typeof column === "object" && typeof column.name === "string"
                    ? column.name
                    : key
              picked[key] = row[key] ?? row[columnName]
            }
            return picked
          })
        }
        const chain = {
          where: () => chain,
          innerJoin: () => chain,
          limit: () => Promise.resolve(rows()),
          for: () => Promise.resolve(rows()),
          orderBy: () => chain,
          then: (
            onFulfilled: (value: MemoryRow[]) => unknown,
            onRejected?: (reason: unknown) => unknown,
          ) => Promise.resolve(rows()).then(onFulfilled, onRejected),
        }
        return chain
      },
    }),
    update: (table?: unknown) => ({
      set: (data: MemoryRow) => ({
        where: () => {
          const rows = tableRows(state, table)
          for (const row of rows) applySet(row, data)
          const result = rows.map(clone)
          return {
            returning: () => Promise.resolve(result),
            then: (
              onFulfilled: (value: unknown) => unknown,
              onRejected?: (reason: unknown) => unknown,
            ) => Promise.resolve(undefined).then(onFulfilled, onRejected),
          }
        },
      }),
    }),
    delete: (table?: unknown) => ({
      where: () => {
        if (table === inventory) state.items = []
        return Promise.resolve()
      },
    }),
    insert: () => ({
      values: () => Promise.resolve(),
    }),
    transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      const runLocked = txChain.then(() => run(api))
      txChain = runLocked.then(
        () => undefined,
        () => undefined,
      )
      return runLocked
    },
  }
  return api
}
