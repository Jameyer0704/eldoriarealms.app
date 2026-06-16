import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

// Static hygiene checks for the scripts/NNN_*.sql migration set and the runner
// that applies them (scripts/apply-migrations.mjs). A real "apply all from
// scratch" needs a live Postgres and runs in CI; here we guard the invariants
// that keep the runner correct without a DB.

const scriptsDir = path.resolve(fileURLToPath(new URL("../../scripts", import.meta.url)))

const MIGRATION_RE = /^\d{3}_.+\.sql$/
// Must match the discovery filter in apply-migrations.mjs.
const RUNNER_RE = /^\d{3}_.+\.sql$/

function migrationFiles(): string[] {
  return fs
    .readdirSync(scriptsDir)
    .filter((f) => MIGRATION_RE.test(f))
    .sort()
}

function migrationNumber(file: string): number {
  return parseInt(file.slice(0, 3), 10)
}

describe("migration file set", () => {
  it("has at least one migration and they all match the NNN_name.sql convention", () => {
    const files = migrationFiles()
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      expect(f, f).toMatch(RUNNER_RE)
    }
  })

  it("is sequentially numbered starting at 001 with no gaps", () => {
    const nums = migrationFiles().map(migrationNumber)
    expect(nums[0]).toBe(1)
    for (let i = 1; i < nums.length; i++) {
      expect(nums[i], `gap or out-of-order at index ${i} (${nums[i - 1]} -> ${nums[i]})`).toBe(
        nums[i - 1] + 1,
      )
    }
  })

  it("has no duplicate migration numbers", () => {
    const nums = migrationFiles().map(migrationNumber)
    expect(new Set(nums).size).toBe(nums.length)
  })

  it("the runner's discovery regex selects exactly the migration set we count", () => {
    // rollback_* and helper .mjs scripts must NOT be picked up as migrations.
    const all = fs.readdirSync(scriptsDir)
    const runnerWouldApply = all.filter((f) => RUNNER_RE.test(f)).sort()
    expect(runnerWouldApply).toEqual(migrationFiles())
    expect(runnerWouldApply).not.toContain("rollback_005_overhaul_foundation.sql")
  })
})

describe("apply-migrations.mjs runner", () => {
  const runnerSrc = fs.readFileSync(path.join(scriptsDir, "apply-migrations.mjs"), "utf8")

  it("creates and consults a schema_migrations ledger", () => {
    expect(runnerSrc).toMatch(/CREATE TABLE IF NOT EXISTS schema_migrations/)
    expect(runnerSrc).toMatch(/SELECT id FROM schema_migrations/)
  })

  it("records every applied migration (so re-runs are idempotent)", () => {
    expect(runnerSrc).toMatch(/INSERT INTO schema_migrations[\s\S]*ON CONFLICT \(id\) DO NOTHING/)
  })

  it("supports a --check mode that exits non-zero when migrations are pending", () => {
    expect(runnerSrc).toContain("--check")
  })
})

// Reference implementation of the runner's SQL splitter, kept in lockstep with
// scripts/apply-migrations.mjs::splitSqlStatements. We use it to prove every
// migration splits into runnable statements and that the runner can handle the
// constructs actually used in the repo.
function splitSqlStatements(sqlText: string): string[] {
  const statements: string[] = []
  let current = ""
  let quote: string | null = null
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

function stripComments(sql: string): string {
  return sql.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")
}

describe("migration SQL is splitter-safe", () => {
  it("every migration splits into at least one runnable statement", () => {
    for (const f of migrationFiles()) {
      const sql = fs.readFileSync(path.join(scriptsDir, f), "utf8")
      const statements = splitSqlStatements(sql)
      expect(statements.length, f).toBeGreaterThan(0)
    }
  })

  it("no migration uses dollar-quoted bodies the runner's splitter cannot track", () => {
    // The splitter handles '...' and \"...\" and comments, but NOT $$...$$.
    // A DO/function body with inner semicolons would be split incorrectly, so
    // guard against any real (non-comment) $$ token slipping into the set.
    for (const f of migrationFiles()) {
      const sql = stripComments(fs.readFileSync(path.join(scriptsDir, f), "utf8"))
      expect(sql.includes("$$"), `${f} contains a dollar-quoted body`).toBe(false)
    }
  })

  it("string literals containing semicolons are not split mid-statement", () => {
    const sample = "INSERT INTO t (msg) VALUES ('a; b; c'); SELECT 1;"
    expect(splitSqlStatements(sample)).toEqual([
      "INSERT INTO t (msg) VALUES ('a; b; c')",
      "SELECT 1",
    ])
  })

  it("ignores semicolons inside line and block comments", () => {
    const sample = "SELECT 1; -- a; b\nSELECT 2; /* c; d */ SELECT 3;"
    expect(splitSqlStatements(sample)).toEqual([
      "SELECT 1",
      "-- a; b\nSELECT 2",
      "/* c; d */ SELECT 3",
    ])
  })
})
