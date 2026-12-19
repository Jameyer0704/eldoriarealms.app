import { describe, expect, it } from "vitest"
import {
  MATURE_AUDIT_LOG_RETENTION_YEARS,
  isMatureAuditLogEligibleForPurge,
  matureAuditRetentionMs,
} from "@/lib/ai/explicit-audit-retention"

describe("mature audit log retention", () => {
  it("retains records for five years", () => {
    expect(MATURE_AUDIT_LOG_RETENTION_YEARS).toBe(5)
    expect(matureAuditRetentionMs()).toBeGreaterThan(5 * 365 * 24 * 60 * 60 * 1000)
  })

  it("does not purge rows younger than the retention window", () => {
    const now = new Date("2030-01-01T00:00:00.000Z")
    const recent = new Date("2029-06-01T00:00:00.000Z")
    expect(isMatureAuditLogEligibleForPurge(recent, now)).toBe(false)
  })

  it("marks rows older than the retention window as purge-eligible", () => {
    const now = new Date("2030-01-01T00:00:00.000Z")
    const old = new Date("2024-01-01T00:00:00.000Z")
    expect(isMatureAuditLogEligibleForPurge(old, now)).toBe(true)
  })
})