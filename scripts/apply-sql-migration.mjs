import { neon } from "@neondatabase/serverless"
import fs from "node:fs"
import path from "node:path"
import { getDatabaseUrl } from "./env-loader.mjs"

const migrationPath = process.argv[2]

if (!migrationPath) {
  console.error("Usage: node scripts/apply-sql-migration.mjs <migration.sql>")
  process.exit(1)
}

const databaseUrl = getDatabaseUrl()

if (!databaseUrl) {
  console.error("DATABASE_URL, POSTGRES_URL, or DATABASE_URL_UNPOOLED must be set.")
  process.exit(1)
}

const fullPath = path.resolve(migrationPath)
const migrationSql = fs.readFileSync(fullPath, "utf8")
const statements = splitSqlStatements(migrationSql)

if (statements.length === 0) {
  console.log(`No SQL statements found in ${migrationPath}.`)
  process.exit(0)
}

const sql = neon(databaseUrl)

for (const [index, statement] of statements.entries()) {
  const label = firstSqlWords(statement)
  process.stdout.write(`Applying statement ${index + 1}/${statements.length}: ${label} ... `)
  await sql.query(statement, [])
  process.stdout.write("ok\n")
}

console.log(`Applied ${statements.length} statements from ${path.basename(migrationPath)}.`)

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
      if (char === "\n") {
        lineComment = false
      }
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
      if (statement) {
        statements.push(statement)
      }
      current = ""
      continue
    }

    current += char
  }

  const finalStatement = current.trim()
  if (finalStatement) {
    statements.push(finalStatement)
  }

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
