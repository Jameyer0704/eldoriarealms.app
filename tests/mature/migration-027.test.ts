import { describe, expect, it } from "vitest"
import fs from "node:fs"

const sql = fs.readFileSync("scripts/027_mature_opt_in.sql", "utf8")

describe("027 mature opt-in migration", () => {
  it("has no dollar quotes", () => {
    expect(sql.includes("$$")).toBe(false)
  })

  it("adds user opt-in columns and audit/usage tables with hashed ip only", () => {
    expect(sql).toContain('"matureOptIn"')
    expect(sql).toContain('"matureAttestedAt"')
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS explicit_attestation_audit")
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS explicit_usage_daily")
    expect(sql).toContain("ip_hash text NOT NULL")
    expect(sql).not.toMatch(/\bip text\b|\bip character\b/i)
  })

  it("grants eldoria_app and records itself", () => {
    expect(sql).toContain("GRANT SELECT, INSERT, UPDATE, DELETE ON explicit_attestation_audit TO eldoria_app")
    expect(sql).toContain("POLICY eldoria_app_all")
    expect(sql).toContain("'027_mature_opt_in'")
  })
})