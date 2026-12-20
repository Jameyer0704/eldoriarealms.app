import { describe, expect, it } from "vitest"
import { buildPlayerPortraitPrompt, portraitCacheKey } from "@/lib/art/portrait-prompt"
import { ART_MANIFEST } from "@/lib/art/manifest"
import { CANONICAL_CHARACTERS } from "@/lib/art/canonical-characters"
import { ROMANTASY_ART_PREFIX } from "@/lib/art/direction"
import type { DistinguishingFeatureId } from "@/lib/game/appearance"

describe("portrait prompt", () => {
  it("keeps the same named faces across painted portraits, items and locations", () => {
    for (const actor of CANONICAL_CHARACTERS) {
      const portrait = ART_MANIFEST[`char.${actor.id}.portrait`]
      expect(portrait).toContain(actor.visual)
      expect(portrait).toContain(ROMANTASY_ART_PREFIX)
    }
    for (const prefix of ["item.legendary.", "rarity.", "location.", "region."]) {
      const entries = Object.entries(ART_MANIFEST).filter(([key]) => key.startsWith(prefix))
      expect(entries.length).toBeGreaterThan(0)
      for (const [, prompt] of entries) expect(prompt).toContain(ROMANTASY_ART_PREFIX)
    }
  })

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

  it("uses the locked Lyra style prefix", () => {
    expect(ROMANTASY_ART_PREFIX).toContain("midnight-navy")
    expect(ROMANTASY_ART_PREFIX).toContain("PG-13")
    expect(ROMANTASY_ART_PREFIX).not.toMatch(/(?<!no ), anime/)
  })

  it("keeps a saved race when the doll lineage is only a fallback", () => {
    const prompt = buildPlayerPortraitPrompt({
      gender: "woman",
      characterRace: "Dwarf",
      lineage: "human",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
    })
    expect(prompt).toContain("Dwarf")
    expect(prompt).not.toContain("Human")
  })

  it("never puts the cache key or a minor age in the prompt", () => {
    const prompt = buildPlayerPortraitPrompt({
      gender: "woman",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
      features: ["pointed-ears"],
    })
    expect(prompt).toContain(ROMANTASY_ART_PREFIX)
    expect(prompt).not.toContain("portrait.player.")
    expect(prompt.toLowerCase()).toContain("fictional adult")
    expect(prompt.toLowerCase()).toContain("pointed")
    expect(prompt).not.toMatch(/\b(1[0-7])\s*years?\s*old\b/)
  })
})