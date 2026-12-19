import { describe, expect, it } from "vitest"
import { MATURE_AGE_REQUIRED } from "@/lib/ai/content-mode"
import {
  isMatureNarrationEligible,
  resolvePlayerRomanceHeat,
  resolveStrictEffectiveContentMode,
} from "@/lib/ai/mature-eligibility"

describe("mature eligibility", () => {
  it("requires signed-in adult with opt-in", () => {
    expect(isMatureNarrationEligible({ isGuest: true, isAdult: true, accountOptIn: true })).toBe(
      false,
    )
    expect(isMatureNarrationEligible({ isGuest: false, isAdult: false, accountOptIn: true })).toBe(
      false,
    )
    expect(isMatureNarrationEligible({ isGuest: false, isAdult: true, accountOptIn: false })).toBe(
      false,
    )
    expect(isMatureNarrationEligible({ isGuest: false, isAdult: true, accountOptIn: true })).toBe(
      true,
    )
  })

  it("strict content mode matrix", () => {
    expect(
      resolveStrictEffectiveContentMode({
        isGuest: true,
        isAdult: true,
        accountOptIn: true,
        sessionContentMode: "mature",
      }),
    ).toBe("standard")
    expect(
      resolveStrictEffectiveContentMode({
        isGuest: false,
        isAdult: false,
        accountOptIn: true,
        sessionContentMode: "mature",
      }),
    ).toBe("standard")
    expect(
      resolveStrictEffectiveContentMode({
        isGuest: false,
        isAdult: true,
        accountOptIn: false,
        sessionContentMode: "mature",
      }),
    ).toBe("standard")
    expect(
      resolveStrictEffectiveContentMode({
        isGuest: false,
        isAdult: true,
        accountOptIn: true,
        sessionContentMode: "mature",
      }),
    ).toBe("mature")
  })

  it("guest explicit request stays closed-door", () => {
    expect(
      resolvePlayerRomanceHeat({
        isGuest: true,
        isAdult: true,
        accountOptIn: true,
        sessionContentMode: "mature",
        requestedHeat: "explicit",
      }),
    ).toBe("closed-door")
  })

  it("exposes mature age error code for under-18 gating", () => {
    expect(MATURE_AGE_REQUIRED).toBe("MATURE_AGE_REQUIRED")
  })
})