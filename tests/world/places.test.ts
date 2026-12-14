import { describe, expect, it } from "vitest"
import { formatPlaceForPrompt, PLACES, resolvePlace } from "@/lib/content/places"
import { formatWorldBibleForPrompt } from "@/lib/world/eldoria-bible"
import { buildDmSystemPrompt } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

const mechanics = {
  skillBlock: "  Stealth: +2",
  classFeatures: "  - Sneak Attack",
  profBonus: 2,
  strMod: 0,
  dexMod: 2,
  playerDying: false,
}

function promptAt(location: string): string {
  return buildDmSystemPrompt({
    mature: false,
    loveInterest: "anyone",
    memory: createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
    storySummary: "",
    partyInfo: "- Hero",
    sessionName: "Test",
    location,
    identityLine: "Maris",
    mechanics,
  })
}

describe("places", () => {
  it("has 21 places, a unique lede, and lore in the word band", () => {
    expect(PLACES).toHaveLength(21)
    const ledes = PLACES.map((place) => place.lore.split(". ")[0])
    expect(new Set(ledes).size).toBe(21)
    for (const place of PLACES) {
      expect(place.lore.startsWith(place.lede)).toBe(true)
      const count = words(place.lore)
      expect(count, place.id).toBeGreaterThanOrEqual(80)
      expect(count, place.id).toBeLessThanOrEqual(120)
      expect(formatPlaceForPrompt(place).length, place.id).toBeLessThanOrEqual(500)
    }
    const regions = new Set(PLACES.map((place) => place.regionId))
    expect(regions.size).toBe(7)
    for (const regionId of regions) {
      expect(PLACES.filter((place) => place.regionId === regionId)).toHaveLength(3)
    }
  })

  it("resolves one place and never the atlas", () => {
    expect(resolvePlace("The Wolf Yard").name).toBe("The Wolf Yard")
    expect(resolvePlace("Frosthold").name).toBe("The Iron Gate")
    expect(resolvePlace("Frosthold — Blackmere Castle").name).toBe("Scar Hall")
    expect(resolvePlace("Llerivalen — the Sunken Court").name).toBe("The Tide Ledger")
    expect(resolvePlace("somewhere new").name).toBe("The Lantern Bridge")
    expect(resolvePlace("").name).toBe("The Lantern Bridge")
    const bible = formatWorldBibleForPrompt("The Wolf Yard")
    expect(bible.length).toBeLessThanOrEqual(900)
    expect(bible).toContain("The Wolf Yard")
    expect(bible).not.toContain("The Iron Gate")
    expect(bible).not.toContain("The Shifting Path")
    expect(bible).not.toContain("## ELDORIA (setting bible)")
    expect(bible).not.toContain("Factions:")
    const dumped = formatWorldBibleForPrompt("somewhere new")
    expect(dumped).toContain("The Lantern Bridge")
    expect(dumped).not.toContain("Silkwood")
  })

  it("puts a single sub-area in the DM prompt", () => {
    const frost = promptAt("Frosthold")
    expect(frost).toContain("The Iron Gate")
    expect(frost).not.toContain("The Wolf Yard")
    expect(frost).not.toContain("The Shifting Path")
    expect(frost).not.toContain("The Beautiful Clearing")
    expect(frost).not.toContain("The Story Toll")
    const yard = promptAt("The Wolf Yard")
    expect(yard).toContain("The Wolf Yard")
    expect(yard).not.toContain("The Iron Gate")
    const unknown = promptAt("somewhere new")
    expect(unknown).toContain("The Lantern Bridge")
    expect(unknown).not.toContain("## ELDORIA (setting bible)")
  })
})