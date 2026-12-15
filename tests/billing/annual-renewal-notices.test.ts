import { describe, expect, it } from "vitest"
import {
  annualRenewalNoticeEventId,
  renewalNoticeWindow,
} from "@/lib/billing/annual-renewal-notices"

describe("annual renewal notices", () => {
  it("targets renewals 30–45 days out", () => {
    const now = new Date("2026-01-01T12:00:00.000Z")
    const { start, end } = renewalNoticeWindow(now)
    const msDay = 86_400_000
    expect(start.getTime()).toBe(now.getTime() + 30 * msDay)
    expect(end.getTime()).toBe(now.getTime() + 45 * msDay)
  })

  it("dedupes on subscription id and period end", () => {
    const end = new Date("2026-06-01T00:00:00.000Z")
    const a = annualRenewalNoticeEventId("sub_123", end)
    const b = annualRenewalNoticeEventId("sub_123", end)
    const c = annualRenewalNoticeEventId("sub_456", end)
    expect(a).toBe(b)
    expect(a).not.toBe(c)
    expect(a).toMatch(/^annual_renewal_notice:/)
  })
})