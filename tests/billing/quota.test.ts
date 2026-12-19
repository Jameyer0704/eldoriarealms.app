import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// checkAiQuota does two sequential reads:
//   1. getUserTier()  → select({plan,status}).from(subscription).where(...)
//   2. turn count      → select({used:count()}).from(aiAuditLog).where(...)
// Both return awaitable arrays. We script the results per call via a queue so
// each test controls exactly what the "DB" returns, without a real Postgres.

const selectResults: unknown[][] = []
let throwOnSelect = false

vi.mock("@/lib/db/index", () => {
  const makeChain = () => {
    const chain = {
      from: () => chain,
      where: () => {
        if (throwOnSelect) throw new Error("connection reset")
        return Promise.resolve(selectResults.shift() ?? [])
      },
    }
    return chain
  }
  return {
    db: {
      select: () => makeChain(),
    },
  }
})

// Silence the error logger so a deliberately-failing path doesn't spam output.
vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}))

vi.mock("@/lib/billing/annual-quota", () => ({
  syncMonthlyQuotaAccess: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/lib/billing/guest-turns", () => ({
  isGuestUserId: vi.fn().mockResolvedValue(false),
  assertGuestTurnAllowed: vi.fn().mockResolvedValue(undefined),
  GUEST_TURN_LIMIT: "GUEST_TURN_LIMIT",
}))

vi.mock("@/lib/billing/owner-access", () => ({
  isOwnerUser: vi.fn().mockResolvedValue(false),
}))

import { checkAiQuota } from "@/lib/billing/quota"
import { FREE_TIER_AI_TURNS } from "@/lib/billing/plans"

function queueTier(rows: Array<{ plan: string; status: string }>) {
  selectResults.push(rows)
}
function queueUsed(used: number) {
  selectResults.push([{ used }])
}
function queueCredits(credits: number) {
  selectResults.push([{ turnCredits: credits }])
}

beforeEach(() => {
  selectResults.length = 0
  throwOnSelect = false
})
afterEach(() => {
  vi.clearAllMocks()
})

describe("checkAiQuota — quota math against the month window", () => {
  it("free user under the limit is allowed and reports usage", async () => {
    queueTier([]) // no subscription → free
    queueUsed(10)
    queueCredits(0)
    const q = await checkAiQuota("user-1")
    expect(q.tier).toBe("free")
    expect(q.limit).toBe(FREE_TIER_AI_TURNS)
    expect(q.used).toBe(10)
    expect(q.window).toBe("day")
    expect(q.allowed).toBe(true)
  })

  it("blocks exactly at the limit (used === limit is NOT allowed)", async () => {
    queueTier([])
    queueUsed(FREE_TIER_AI_TURNS)
    queueCredits(0)
    const q = await checkAiQuota("user-1")
    expect(q.allowed).toBe(false)
  })

  it("allows the final turn one below the limit", async () => {
    queueTier([])
    queueUsed(FREE_TIER_AI_TURNS - 1)
    queueCredits(0)
    expect((await checkAiQuota("user-1")).allowed).toBe(true)
  })

  it("paid tier uses that tier's higher monthly limit", async () => {
    queueTier([{ plan: "basic", status: "active" }])
    queueUsed(199)
    queueCredits(0)
    const q = await checkAiQuota("user-1")
    expect(q.tier).toBe("basic")
    expect(q.limit).toBe(200)
    expect(q.window).toBe("month")
    expect(q.allowed).toBe(true)
  })

  it("max tier is capped, not unlimited", async () => {
    queueTier([{ plan: "max", status: "active" }])
    queueUsed(10)
    queueCredits(0)
    const q = await checkAiQuota("user-1")
    expect(q.tier).toBe("max")
    expect(q.limit).toBe(1100)
    expect(q.allowed).toBe(true)
    expect(q.used).toBe(10)
  })

  it("banked credits cover a turn after the included allowance is gone", async () => {
    queueTier([])
    queueUsed(FREE_TIER_AI_TURNS)
    queueCredits(3)
    const q = await checkAiQuota("user-1")
    expect(q.allowed).toBe(true)
    expect(q.creditSpend).toBe(1)
    expect(q.credits).toBe(3)
  })

  it("an image needs two units, so one leftover included turn is not enough without credits", async () => {
    queueTier([])
    queueUsed(FREE_TIER_AI_TURNS - 1)
    queueCredits(0)
    const q = await checkAiQuota("user-1", { cost: 2 })
    expect(q.allowed).toBe(false)
  })

  it("treats a null/missing count row as zero used", async () => {
    queueTier([])
    selectResults.push([]) // count query returns no row
    queueCredits(0)
    const q = await checkAiQuota("user-1")
    expect(q.used).toBe(0)
    expect(q.allowed).toBe(true)
  })
})

describe("checkAiQuota — failure mode (fail-closed by default)", () => {
  it("throws QUOTA_UNAVAILABLE on a DB error for paid surfaces (fail closed)", async () => {
    throwOnSelect = true
    await expect(checkAiQuota("user-1")).rejects.toThrow("QUOTA_UNAVAILABLE")
  })

  it("fails OPEN as free tier only when explicitly requested (guest path)", async () => {
    throwOnSelect = true
    const q = await checkAiQuota("user-1", { failOpen: true })
    expect(q.allowed).toBe(true)
    expect(q.tier).toBe("free")
    expect(q.limit).toBe(FREE_TIER_AI_TURNS)
  })
})
