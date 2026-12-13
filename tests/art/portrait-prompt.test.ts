import { describe, expect, it } from "vitest"
import { buildPlayerPortraitPrompt, portraitCacheKey } from "@/lib/art/portrait-prompt"
import type { DistinguishingFeatureId } from "@/lib/game/appearance"

describe("portrait prompt", () => {
  it("uses one cache key for the same traits and ignores name", () => {
    const base = {
      gender: "woman" as const,
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
      features: ["horns", "freckles"] as DistinguishingFeatureId[],
    }
    expect(portraitCacheKey({ ...base, name: "Vesper" })).toBe(
      portraitCacheKey({ ...base, name: "Other", features: ["freckles", "horns"] }),
    )
    expect(portraitCacheKey({ ...base, hair: "Silver" })).not.toBe(portraitCacheKey(base))
  })

  it("never puts the cache key or a minor age in the prompt", () => {
    const prompt = buildPlayerPortraitPrompt({
      gender: "woman",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
      features: ["pointed-ears"],
    })
    expect(prompt).not.toContain("portrait.player.")
    expect(prompt.toLowerCase()).toContain("fictional adult")
    expect(prompt.toLowerCase()).toContain("pointed")
    expect(prompt).not.toMatch(/\b(1[0-7])\s*years?\s*old\b/)
  })
})