import { describe, expect, it } from "vitest"
import {
  EXPLICIT_NARRATION_BEAT_RATIO_CAP,
  applyExplicitBeatCap,
  explicitBeatCapExceeded,
} from "@/lib/ai/mature-cap"

describe("explicit beat cap", () => {
  it("uses a one-third ratio cap", () => {
    expect(EXPLICIT_NARRATION_BEAT_RATIO_CAP).toBeCloseTo(1 / 3)
  })

  it("allows explicit when ratios stay at or below one third", () => {
    expect(
      applyExplicitBeatCap("explicit", {
        rollingTotal: 8,
        rollingExplicit: 2,
        taleTotal: 8,
        taleExplicit: 2,
      }),
    ).toBe("explicit")
    expect(explicitBeatCapExceeded({
      rollingTotal: 8,
      rollingExplicit: 2,
      taleTotal: 8,
      taleExplicit: 2,
    })).toBe(false)
  })

  it("downshifts to steamy when either window would exceed one third", () => {
    const counts = {
      rollingTotal: 5,
      rollingExplicit: 2,
      taleTotal: 20,
      taleExplicit: 5,
    }
    expect(explicitBeatCapExceeded(counts)).toBe(true)
    expect(applyExplicitBeatCap("explicit", counts)).toBe("steamy")
  })

  it("does not cap non-explicit heat levels", () => {
    expect(applyExplicitBeatCap("steamy", {
      rollingTotal: 99,
      rollingExplicit: 99,
      taleTotal: 99,
      taleExplicit: 99,
    })).toBe("steamy")
  })
})