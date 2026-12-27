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

function applySet(row: MemoryRow, data: MemoryRow) {
  Object.assign(row, clone(data))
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
    update: (table: unknown) => ({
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
    delete: (table: unknown) => ({
      where: () => {
        if (table === inventory) state.items = []
        return Promise.resolve()
      },
    }),
    insert: () => ({
      values: () => Promise.resolve(),
    }),
    transaction: async (run: (tx: typeof api) => Promise<unknown>) => {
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
