import { describe, it, expect } from "vitest"
import { tierHasFeature, type TierFeature } from "@/lib/billing/plans"

describe("mature mode is not a paid tier feature", () => {
  it("tier feature union does not include mature", () => {
    const exercise = (feature: TierFeature) => tierHasFeature("max", feature)
    const features: TierFeature[] = [
      "images",
      "tts",
      "premium_narrator",
      "exclusive_archetypes",
      "priority_dm",
    ]
    for (const f of features) {
      expect(exercise(f)).toBe(true)
    }
    // @ts-expect-error mature must not be a billable TierFeature
    const _blocked: TierFeature = "mature"
    void _blocked
  })
})