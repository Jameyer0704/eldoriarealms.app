import { describe, expect, it } from "vitest"
import { formatOperatorSpend } from "@/lib/admin/operator-math"

describe("operator spend lines", () => {
  it("formats today's caps in dollars and names a tripped breaker", () => {
    const open = formatOperatorSpend({
      unavailable: false,
      globalCents: 250,
      globalCapCents: 2500,
      freeCents: 40,
      freeCapCents: 500,
      globalTripped: false,
      freeTripped: false,
    })
    expect(open.unavailable).toBe(false)
    expect(open.globalLine).toBe("All players: $2.50 of $25.00")
    expect(open.freeLine).toBe("Free and guest pool: $0.40 of $5.00")
    expect(open.status).toBeNull()

    expect(
      formatOperatorSpend({
        unavailable: false,
        globalCents: 2500,
        globalCapCents: 2500,
        freeCents: 500,
        freeCapCents: 500,
        globalTripped: true,
        freeTripped: true,
      }).status,
    ).toBe("Global cap is on. New AI calls are paused.")

    expect(
      formatOperatorSpend({
        unavailable: false,
        globalCents: 100,
        globalCapCents: 2500,
        freeCents: 500,
        freeCapCents: 500,
        globalTripped: false,
        freeTripped: true,
      }).status,
    ).toBe("Free-tier cap is on. Subscribers still play.")
  })

  it("does not pretend the spend is zero when the query failed", () => {
    const down = formatOperatorSpend({
      unavailable: true,
      globalCents: 0,
      globalCapCents: 0,
      freeCents: 0,
      freeCapCents: 0,
      globalTripped: false,
      freeTripped: false,
    })
    expect(down.unavailable).toBe(true)
    expect(down.globalLine).toBe("")
    expect(down.freeLine).toBe("")
    expect(down.status).toBeNull()
  })
})