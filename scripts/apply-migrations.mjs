// Ordered migration runner with schema_migrations tracking.
//
//   node scripts/apply-migrations.mjs           apply all pending migrations
//   node scripts/apply-migrations.mjs --check   exit 1 if any are pending (CI)
//
// Migration files are scripts/NNN_name.sql; the tracking id is the filename
// without the .sql extension. Single files can still be applied directly with
// scripts/apply-sql-migration.mjs (which does not record tracking rows for
// files that don't insert their own).

import { neon } from "@neondatabase/serverless"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { getDatabaseUrl } from "./env-loader.mjs"

const checkOnly = process.argv.includes("--check")
const scriptsDir = path.dirname(fileURLToPath(import.meta.url))

const databaseUrl = getDatabaseUrl()
if (!databaseUrl) {
  console.error("DATABASE_URL, POSTGRES_URL, or DATABASE_URL_UNPOOLED must be set.")
  process.exit(1)
}

const sql = neon(databaseUrl)

await sql.query(
  `CREATE TABLE IF NOT EXISTS schema_migrations (
     id TEXT PRIMARY KEY,
     applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   )`,
  [],
)

const files = fs
  .readdirSync(scriptsDir)
  .filter((f) => /^\d{3}_.+\.sql$/.test(f))
  .sort()

const appliedRows = await sql.query("SELECT id FROM schema_migrations", [])
const applied = new Set(appliedRows.map((r) => r.id))

const pending = files.filter((f) => !applied.has(f.replace(/\.sql$/, "")))

if (pending.length === 0) {
  console.log(`Up to date: ${files.length} migrations, none pending.`)
  process.exit(0)
}

if (checkOnly) {
  console.error(`Pending migrations: ${pending.join(", ")}`)
  process.exit(1)
}

for (const file of pending) {
  const id = file.replace(/\.sql$/, "")
  console.log(`── Applying ${file} ──`)
  const statements = splitSqlStatements(fs.readFileSync(path.join(scriptsDir, file), "utf8"))
  for (const [index, statement] of statements.entries()) {
    const label = firstSqlWords(statement)
    process.stdout.write(`  ${index + 1}/${statements.length}: ${label} ... `)
    await sql.query(statement, [])
    process.stdout.write("ok\n")
  }
  await sql.query("INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING", [id])
  console.log(`  recorded ${id}`)
}

console.log(`Applied ${pending.length} migration(s).`)

function splitSqlStatements(sqlText) {
  const statements = []
  let current = ""
  let quote = null
  let lineComment = false
  let blockComment = false

  for (let i = 0; i < sqlText.length; i += 1) {
    const char = sqlText[i]
    const next = sqlText[i + 1]

    if (lineComment) {
      current += char
      if (char === "\n") lineComment = false
      continue
    }
    if (blockComment) {
      current += char
      if (char === "*" && next === "/") {
        current += next
        i += 1
        blockComment = false
      }
      continue
    }
    if (!quote && char === "-" && next === "-") {
      current += char + next
      i += 1
      lineComment = true
      continue
    }
    if (!quote && char === "/" && next === "*") {
      current += char + next
      i += 1
      blockComment = true
      continue
    }
    if ((char === "'" || char === '"') && !quote) {
      quote = char
      current += char
      continue
    }
    if (quote && char === quote) {
      current += char
      if (next === quote) {
        current += next
        i += 1
      } else {
        quote = null
      }
      continue
    }
    if (!quote && char === ";") {
      const statement = current.trim()
      if (statement) statements.push(statement)
      current = ""
      continue
    }
    current += char
  }

  const finalStatement = current.trim()
  if (finalStatement) statements.push(finalStatement)
  return statements
}

function firstSqlWords(statement) {
  return statement
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(" ")
}
