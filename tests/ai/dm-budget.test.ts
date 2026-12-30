import { describe, expect, it } from "vitest"
import {
  canStartDmAttempt,
  dmAttemptTimeoutMs,
  DM_TURN_ATTEMPT_MS,
  DM_WALL_BUDGET_MS,
  isDmTimeoutError,
  remainingDmBudgetMs,
} from "@/lib/ai/dm-budget"

describe("DM wall-clock budget", () => {
  it("keeps the total DM budget under the 60s route limit", () => {
    expect(DM_WALL_BUDGET_MS).toBeLessThan(60_000)
    expect(DM_WALL_BUDGET_MS).toBeGreaterThan(DM_TURN_ATTEMPT_MS)
  })

  it("shrinks the attempt timeout to the remaining budget", () => {
    expect(dmAttemptTimeoutMs({ opening: false, remainingMs: 8_000 })).toBe(8_000)
    expect(dmAttemptTimeoutMs({ opening: false, remainingMs: 40_000 })).toBe(DM_TURN_ATTEMPT_MS)
  })

  it("refuses a new attempt when too little time remains", () => {
    expect(canStartDmAttempt(remainingDmBudgetMs(0, DM_WALL_BUDGET_MS - 500))).toBe(false)
    expect(canStartDmAttempt(10_000)).toBe(true)
  })

  it("recognises abort and timeout errors", () => {
    const timeout = new Error("The operation was aborted")
    timeout.name = "TimeoutError"
    expect(isDmTimeoutError(timeout)).toBe(true)
    expect(isDmTimeoutError(new Error("rate limited"))).toBe(false)
  })
})
