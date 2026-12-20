import { describe, expect, it } from "vitest"
import fs from "node:fs"

const sql = fs.readFileSync("scripts/026_affiliate.sql", "utf8")

describe("026 affiliate migration", () => {
  it("has no dollar quotes", () => {
    expect(sql.includes("$$")).toBe(false)
  })

  it("creates the three tables idempotently with hashed ip only", () => {
    for (const table of ["affiliate_campaign_links", "affiliate_campaign_clicks", "affiliate_conversions"]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`)
    }
    expect(sql).toContain("ip_hash text NOT NULL")
    expect(sql).not.toMatch(/\bip text\b|\bip character\b/i)
    expect(sql).not.toContain("x-forwarded-for")
  })

  it("enables RLS and records itself", () => {
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY")
    expect(sql).toContain("ON CONFLICT (id) DO NOTHING")
    expect(sql).toContain("'026_affiliate'")
  })
})