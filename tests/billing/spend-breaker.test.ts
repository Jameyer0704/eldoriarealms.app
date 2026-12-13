import { describe, expect, it } from "vitest"
import {
  SPEND_BREAKER_FREE_MESSAGE,
  SPEND_BREAKER_GLOBAL_MESSAGE,
  decideSpendBreaker,
  parseUsdCap,
  usdToMicrocents,
} from "@/lib/billing/spend-breaker-math"

const GLOBAL = usdToMicrocents(25)
const FREE = usdToMicrocents(5)

describe("spend breaker math", () => {
  it("uses 25 and 5 when env is empty, and keeps an explicit 0", () => {
    expect(parseUsdCap(undefined, 25)).toBe(25)
    expect(parseUsdCap("  ", 25)).toBe(25)
    expect(parseUsdCap("nope", 5)).toBe(5)
    expect(parseUsdCap("-3", 25)).toBe(25)
    expect(parseUsdCap("0", 25)).toBe(0)
    expect(usdToMicrocents(25)).toBe(2_500_000_000)
    expect(usdToMicrocents(5)).toBe(500_000_000)
  })

  it("lets subscribers through a tripped free pool and blocks them on the global cap", () => {
    const freeTripped = decideSpendBreaker({
      globalMicrocents: usdToMicrocents(4),
      freeMicrocents: usdToMicrocents(5),
      globalCapMicrocents: GLOBAL,
      freeCapMicrocents: FREE,
      exemptFromFreePool: false,
      inFlightFollowUp: false,
    })
    expect(freeTripped.allowed).toBe(false)
    expect(freeTripped.code).toBe("AI_SPEND_BREAKER_FREE")
    expect(freeTripped.playerMessage).toBe(SPEND_BREAKER_FREE_MESSAGE)

    const subscriber = decideSpendBreaker({
      globalMicrocents: usdToMicrocents(4),
      freeMicrocents: usdToMicrocents(5),
      globalCapMicrocents: GLOBAL,
      freeCapMicrocents: FREE,
      exemptFromFreePool: true,
      inFlightFollowUp: false,
    })
    expect(subscriber.allowed).toBe(true)
    expect(subscriber.code).toBeNull()

    const globalHit = decideSpendBreaker({
      globalMicrocents: GLOBAL,
      freeMicrocents: 0,
      globalCapMicrocents: GLOBAL,
      freeCapMicrocents: FREE,
      exemptFromFreePool: true,
      inFlightFollowUp: false,
    })
    expect(globalHit.code).toBe("AI_SPEND_BREAKER_GLOBAL")
    expect(globalHit.playerMessage).toBe(SPEND_BREAKER_GLOBAL_MESSAGE)
  })

  it("lets an in-flight dice follow-up finish", () => {
    const decision = decideSpendBreaker({
      globalMicrocents: GLOBAL,
      freeMicrocents: FREE,
      globalCapMicrocents: GLOBAL,
      freeCapMicrocents: FREE,
      exemptFromFreePool: false,
      inFlightFollowUp: true,
    })
    expect(decision.allowed).toBe(true)
    expect(decision.code).toBeNull()
  })

  it("does not mention mature mode", () => {
    expect(`${SPEND_BREAKER_FREE_MESSAGE} ${SPEND_BREAKER_GLOBAL_MESSAGE}`).not.toMatch(/mature|nsfw|21\+/i)
  })
})