import { getTableConfig } from "drizzle-orm/pg-core"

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
export async function createTables(engine, tables) {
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
