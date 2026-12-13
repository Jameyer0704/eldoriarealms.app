import { describe, expect, it } from "vitest"
import fs from "node:fs"

const sql = fs.readFileSync("scripts/022_affiliate_profit_share.sql", "utf8")

describe("022 affiliate migration", () => {
  it("has no dollar quotes", () => {
    expect(sql.includes("$$")).toBe(false)
  })

  it("creates every table idempotently", () => {
    for (const table of [
      "affiliates",
      "affiliate_clicks",
      "affiliate_referrals",
      "affiliate_monthly_statements",
      "affiliate_statement_lines",
      "affiliate_payouts",
      "affiliate_known_devices",
      "affiliate_audit_log",
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`)
    }
  })

  it("creates indexes with IF NOT EXISTS and records itself", () => {
    expect(sql).toContain("CREATE INDEX IF NOT EXISTS")
    expect(sql).toContain("CREATE UNIQUE INDEX IF NOT EXISTS affiliate_referrals_user_idx")
    expect(sql).toContain("ON CONFLICT (id) DO NOTHING")
    expect(sql).toContain("'022_affiliate_profit_share'")
  })

  it("drops checks before adding them", () => {
    expect(sql).toContain("DROP CONSTRAINT IF EXISTS affiliates_tier_check")
    expect(sql).toContain("ADD CONSTRAINT affiliates_tier_check")
  })
})