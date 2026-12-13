import { describe, expect, it } from "vitest"
import { shouldOfferTurnRefill, turnsRemaining } from "@/lib/billing/turn-remaining"

describe("turn remaining", () => {
  it("counts included turns plus banked credits", () => {
    expect(turnsRemaining({ used: 10, limit: 12, credits: 0 })).toBe(2)
    expect(turnsRemaining({ used: 12, limit: 12, credits: 0 })).toBe(0)
    expect(turnsRemaining({ used: 12, limit: 12, credits: 5 })).toBe(5)
    expect(turnsRemaining({ used: 0, limit: null, credits: 0 })).toBeNull()
  })

  it("offers a refill at two turns or fewer, and never for unlimited", () => {
    expect(shouldOfferTurnRefill(2)).toBe(true)
    expect(shouldOfferTurnRefill(0)).toBe(true)
    expect(shouldOfferTurnRefill(3)).toBe(false)
    expect(shouldOfferTurnRefill(null)).toBe(false)
  })
})
