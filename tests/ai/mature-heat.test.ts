import { describe, expect, it } from "vitest"
import { EXPLICIT_CONTENT_ENABLED } from "@/lib/ai/mature-explicit-gate"
import {
  HEAT_PROMPT_MARKERS,
  allowedRomanceHeatLevelsForUi,
  buildHeatContentGuidelines,
  resolveEffectiveRomanceHeat,
} from "@/lib/ai/mature-heat"

describe("romance heat resolver", () => {
  it("forces guests and under-age to closed-door", () => {
    expect(
      resolveEffectiveRomanceHeat({
        isGuest: true,
        isAdult: true,
        accountOptIn: true,
        sessionContentMode: "mature",
        requestedHeat: "explicit",
      }),
    ).toBe("closed-door")
    expect(
      resolveEffectiveRomanceHeat({
        isGuest: false,
        isAdult: false,
        accountOptIn: true,
        sessionContentMode: "mature",
        requestedHeat: "steamy",
      }),
    ).toBe("closed-door")
  })

  it("requires account opt-in and mature session for slow-burn and above", () => {
    expect(
      resolveEffectiveRomanceHeat({
        isGuest: false,
        isAdult: true,
        accountOptIn: false,
        sessionContentMode: "mature",
        requestedHeat: "steamy",
      }),
    ).toBe("closed-door")
    expect(
      resolveEffectiveRomanceHeat({
        isGuest: false,
        isAdult: true,
        accountOptIn: true,
        sessionContentMode: "standard",
        requestedHeat: "steamy",
      }),
    ).toBe("closed-door")
  })

  it("never returns explicit while the legal gate is off", () => {
    expect(EXPLICIT_CONTENT_ENABLED).toBe(false)
    const heat = resolveEffectiveRomanceHeat({
      isGuest: false,
      isAdult: true,
      accountOptIn: true,
      sessionContentMode: "mature",
      requestedHeat: "explicit",
    })
    expect(heat).toBe("steamy")
    expect(heat).not.toBe("explicit")
  })

  it("excludes explicit from UI stops while the gate is off", () => {
    expect(allowedRomanceHeatLevelsForUi(false)).toEqual(["closed-door"])
    expect(allowedRomanceHeatLevelsForUi(true)).toEqual(["closed-door", "slow-burn", "steamy"])
    expect(allowedRomanceHeatLevelsForUi(true)).not.toContain("explicit")
  })
})

describe("heat prompt blocks", () => {
  it("never injects explicit (M3) prompt text while the gate is off", () => {
    const explicitBlock = buildHeatContentGuidelines("explicit")
    expect(explicitBlock).toContain(HEAT_PROMPT_MARKERS.steamy)
    expect(explicitBlock).not.toContain(HEAT_PROMPT_MARKERS.explicit)
    expect(explicitBlock).not.toMatch(/unfiltered, steamy romance novel/i)
  })

  it("steamy block fades before explicit sexual acts", () => {
    const steamy = buildHeatContentGuidelines("steamy")
    expect(steamy).toMatch(/Fade to black warmly before explicit sexual acts/i)
    expect(steamy).toContain("🎲 ROLL: d20+N")
  })

  it("closed-door block is PG-13", () => {
    const closed = buildHeatContentGuidelines("closed-door")
    expect(closed).toContain(HEAT_PROMPT_MARKERS.closedDoor)
  })
})