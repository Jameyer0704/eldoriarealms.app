import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import { getTableConfig } from "drizzle-orm/pg-core"
import {
  user,
  players,
  gameSessions,
  gameEvents,
  inventory,
  gameEngineOutputs,
} from "@/lib/db/schema"

// A private, disposable PostgreSQL instance. Never accept a URL or a data directory.
export const cluster =
  import.meta.env.MODE === "multi"
    ? await (await import("./native-cluster.mjs")).openLocalCluster()
    : null
export const engine = cluster ?? new PGlite()
export const db = cluster?.db ?? drizzle(engine)
const tables = [user, gameSessions, players, inventory, gameEvents, gameEngineOutputs]
const quote = (name) => '"' + name.replaceAll('"', '""') + '"'

function definition(column) {
  const type = column.getSQLType()
  const parts = [quote(column.name), type]
  if (column.primary) parts.push("primary key")
  if (column.notNull) parts.push("not null")
  if (column.isUnique) parts.push("unique")
  const value = column.default
  if (value !== undefined) {
    if (type.startsWith("timestamp")) parts.push("default now()")
    else {
      const serialized = typeof value === "object" ? JSON.stringify(value) : String(value)
      parts.push("default '" + serialized.replaceAll("'", "''") + "'")
    }
  }
  return parts.join(" ")
}

// Only trusted column metadata from the checked-in Drizzle tables is interpolated.
// Migrations and deployed databases are deliberately outside this harness.
export async function createFixtureTables() {
  for (const table of tables) {
    const { name, columns } = getTableConfig(table)
    await engine.exec(
      "CREATE TABLE " + quote(name) + " (" + columns.map(definition).join(", ") + ")",
    )
  }
  for (const table of tables) {
    const { name, foreignKeys } = getTableConfig(table)
    for (const fk of foreignKeys) {
      const { columns, foreignTable, foreignColumns } = fk.reference()
      const list = (cols) => "(" + cols.map((c) => quote(c.name)).join(",") + ")"
      await engine.exec(
        "ALTER TABLE " +
          quote(name) +
          " ADD FOREIGN KEY " +
          list(columns) +
          " REFERENCES " +
          quote(getTableConfig(foreignTable).name) +
          list(foreignColumns),
      )
    }
  }
}
