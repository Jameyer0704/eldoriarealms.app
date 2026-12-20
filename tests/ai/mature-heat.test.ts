import { afterEach, describe, expect, it, vi } from "vitest"
import { LEGAL_GATE_EXPLICIT_ENABLED } from "@/lib/ai/mature-explicit-gate"
import {
  HEAT_PROMPT_MARKERS,
  allowedRomanceHeatLevelsForUi,
  buildHeatContentGuidelines,
  resolveEffectiveRomanceHeat,
} from "@/lib/ai/mature-heat"

const usTx = {
  headers: {
    "x-vercel-ip-country": "US",
    "x-vercel-ip-country-region": "TX",
  },
}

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

  it("caps explicit to steamy for blocklisted states", () => {
    expect(LEGAL_GATE_EXPLICIT_ENABLED).toBe(true)
    vi.stubEnv("LEGAL_GATE_EXPLICIT_ENABLED", "true")
    const heat = resolveEffectiveRomanceHeat({
      isGuest: false,
      isAdult: true,
      accountOptIn: true,
      sessionContentMode: "mature",
      requestedHeat: "explicit",
      req: {
        headers: {
          "x-vercel-ip-country": "US",
          "x-vercel-ip-country-region": "SD",
        },
      },
    })
    expect(heat).toBe("steamy")
    vi.unstubAllEnvs()
  })

  it("allows explicit for eligible mature accounts when env gate is on", () => {
    vi.stubEnv("LEGAL_GATE_EXPLICIT_ENABLED", "true")
    const heat = resolveEffectiveRomanceHeat({
      isGuest: false,
      isAdult: true,
      accountOptIn: true,
      sessionContentMode: "mature",
      requestedHeat: "explicit",
      req: usTx,
    })
    expect(heat).toBe("explicit")
    vi.unstubAllEnvs()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("includes explicit in UI stops when legal and region gates pass", () => {
    vi.stubEnv("LEGAL_GATE_EXPLICIT_ENABLED", "true")
    expect(allowedRomanceHeatLevelsForUi(false)).toEqual(["closed-door"])
    expect(allowedRomanceHeatLevelsForUi(true, usTx)).toEqual([
      "closed-door",
      "slow-burn",
      "steamy",
      "explicit",
    ])
    vi.unstubAllEnvs()
  })
})

describe("heat prompt blocks", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("injects explicit (M3) prompt text when the gate and region allow it", () => {
    vi.stubEnv("LEGAL_GATE_EXPLICIT_ENABLED", "true")
    const explicitBlock = buildHeatContentGuidelines("explicit", usTx)
    expect(explicitBlock).toContain(HEAT_PROMPT_MARKERS.explicit)
    expect(explicitBlock).toMatch(/unfiltered, explicit romance novel/i)
  })

  it("falls back to steamy prompt for blocklisted regions", () => {
    vi.stubEnv("LEGAL_GATE_EXPLICIT_ENABLED", "true")
    const explicitBlock = buildHeatContentGuidelines("explicit", {
      headers: { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "OH" },
    })
    expect(explicitBlock).toContain(HEAT_PROMPT_MARKERS.steamy)
    expect(explicitBlock).not.toContain(HEAT_PROMPT_MARKERS.explicit)
  })

  it("steamy block preserves open-door sensual romance", () => {
    const steamy = buildHeatContentGuidelines("steamy")
    expect(steamy).toMatch(/open-door, deeply sensual/i)
    expect(steamy).toContain("🎲 ROLL: d20+N")
  })

  it("closed-door block is PG-13", () => {
    const closed = buildHeatContentGuidelines("closed-door")
    expect(closed).toContain(HEAT_PROMPT_MARKERS.closedDoor)
  })
})