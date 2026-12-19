import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  anonymousAuditIsPrunable,
  anonymousSessionIsPrunable,
  retentionStatements,
} from "@/lib/db/retention"

describe("retention predicates", () => {
  const now = new Date("2026-01-15T00:00:00Z")

  it("anonymous session prunability", () => {
    const old = new Date("2025-12-01T00:00:00Z")
    expect(
      anonymousSessionIsPrunable({
        email: "x@anonymous.eldoria",
        status: "playing",
        updatedAt: old,
        now,
        hasRevenueLedger: false,
        hasActiveSubscription: false,
      }),
    ).toBe(false)

    expect(
      anonymousSessionIsPrunable({
        email: "x@anonymous.eldoria",
        status: "waiting",
        updatedAt: old,
        now,
        hasRevenueLedger: false,
        hasActiveSubscription: false,
      }),
    ).toBe(true)

    expect(
      anonymousSessionIsPrunable({
        email: "x@anonymous.eldoria",
        status: "waiting",
        updatedAt: old,
        now,
        hasRevenueLedger: true,
        hasActiveSubscription: false,
      }),
    ).toBe(false)

    expect(
      anonymousSessionIsPrunable({
        email: "x@anonymous.eldoria",
        status: "finished",
        updatedAt: new Date("2026-01-05T00:00:00Z"),
        now,
        hasRevenueLedger: false,
        hasActiveSubscription: false,
      }),
    ).toBe(false)

    expect(
      anonymousSessionIsPrunable({
        email: "ada@example.com",
        status: "waiting",
        updatedAt: old,
        now,
        hasRevenueLedger: false,
        hasActiveSubscription: false,
      }),
    ).toBe(false)
  })

  it("anonymous audit prunability", () => {
    const old = new Date("2025-12-01T00:00:00Z")
    expect(
      anonymousAuditIsPrunable({
        email: "x@anonymous.eldoria",
        createdAt: old,
        now,
        hasRevenueLedger: false,
        hasAffiliateReferral: false,
      }),
    ).toBe(true)
    expect(
      anonymousAuditIsPrunable({
        email: "x@anonymous.eldoria",
        createdAt: old,
        now,
        hasRevenueLedger: false,
        hasAffiliateReferral: true,
      }),
    ).toBe(false)
  })
})

describe("retention SQL", () => {
  it("only deletes allowed tables", () => {
    for (const { sql } of retentionStatements()) {
      expect(sql).toMatch(
        /^\s*DELETE\s+FROM\s+(game_events|session_invites|rate_limits|game_sessions|ai_audit_log|guest_ip_turns)\b/i,
      )
    }
    const joined = retentionStatements()
      .map((s) => s.sql)
      .join("\n")
    expect(joined).not.toMatch(
      /DELETE\s+FROM\s+(billing_revenue_ledger|billing_events|subscription|"user"|affiliates|affiliate_referrals|affiliate_clicks|affiliate_monthly_statements|affiliate_statement_lines|affiliate_payouts|affiliate_known_devices|affiliate_audit_log|generated_art)\b/i,
    )
  })

  it("stale anonymous sessions statement shape", () => {
    const stmt = retentionStatements().find((s) => s.name === "stale_anonymous_sessions")?.sql ?? ""
    expect(stmt).toContain("waiting")
    expect(stmt).toContain("finished")
    expect(stmt).not.toContain("'playing'")
  })

  it("cleanup route fails closed and uses retentionStatements", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "app/api/cron/cleanup/route.ts"),
      "utf8",
    )
    expect(src).toContain("if (!secret")
    expect(src).toContain("retentionStatements")
    expect(src).not.toMatch(/secret\s*&&\s*req\.headers\.get\("authorization"\)\s*!==/)
  })
})