import { describe, expect, it } from "vitest"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { turnErrorCopy } from "@/lib/game/turn-error-copy"

describe("turn error copy", () => {
  it("says a voided turn was not spent and that Retry is free", () => {
    const copy = turnErrorCopy({ kind: "voided" })
    expect(copy.turnSpent).toBe(false)
    expect(copy.retryFree).toBe(true)
    expect(copy.message).toMatch(/not counted|not spent|was not used/i)
    expect(copy.message).toMatch(/Retry is free/i)
    expect(copy.message).not.toMatch(/Turn unconfirmed/)
  })

  it("says an unconfirmed turn is not counted until a reply appears", () => {
    const copy = turnErrorCopy({ kind: "unconfirmed" })
    expect(copy.turnSpent).toBe(false)
    expect(copy.message).toMatch(/not counted|not spent/i)
    expect(copy.message).toMatch(/reply/i)
  })

  it("treats quota and guest-cap errors as a different wall", () => {
    const quota = turnErrorCopy({ kind: "quota" })
    expect(quota.turnSpent).toBe(false)
    expect(quota.retryFree).toBe(false)
    expect(quota.message).toMatch(/turns/i)
    expect(quota.message).not.toMatch(/Retry is free/i)

    const guest = turnErrorCopy({ kind: "guest-cap" })
    expect(guest.turnSpent).toBe(false)
    expect(guest.message).toContain(String(GUEST_TURN_CAP))
    expect(guest.message).toMatch(/guest/i)
    expect(guest.message).not.toMatch(/Retry is free/i)
  })

  it("maps narrator codes onto spent-or-not copy", () => {
    expect(turnErrorCopy({ code: "DM_UNAVAILABLE" }).retryFree).toBe(true)
    expect(turnErrorCopy({ code: "TURN_UNCONFIRMED" }).kind).toBe("unconfirmed")
    expect(turnErrorCopy({ code: "AI_QUOTA_EXCEEDED" }).kind).toBe("quota")
    expect(turnErrorCopy({ code: "GUEST_TURN_LIMIT" }).kind).toBe("guest-cap")
    expect(turnErrorCopy({ code: "DM_UNAVAILABLE" }).message).toMatch(/not counted|Retry is free/i)
  })
})
