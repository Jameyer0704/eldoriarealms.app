import { describe, expect, it } from "vitest"
import {
  lineageToCharacterRace,
  parseAppearance,
  presetAppearance,
  formatAppearanceSummary,
} from "@/lib/game/appearance"
import {
  CHARACTER_META_PREFIX,
  characterMetaFromConditions,
  encodeCharacterMeta,
  formatAppearanceForPrompt,
  visibleConditions,
} from "@/lib/game/character-meta"

describe("appearance schema", () => {
  it("round-trips a pre-wave meta with no appearance", () => {
    const meta = {
      gender: "woman" as const,
      pronouns: "she/her",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
      archetypeTitle: "The Enchantress",
      loveInterest: "anyone" as const,
    }
    expect(characterMetaFromConditions(encodeCharacterMeta(["Blessed"], meta))).toEqual(meta)
    expect(visibleConditions(encodeCharacterMeta(["Blessed"], meta))).toEqual(["Blessed"])
  })

  it("keeps the legacy appearance sentence for metas without the new object", () => {
    const meta = {
      gender: "woman" as const,
      pronouns: "she/her",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
      archetypeTitle: "The Enchantress",
      loveInterest: "anyone" as const,
    }
    expect(formatAppearanceForPrompt(meta)).toContain("court gown")
    expect(formatAppearanceSummary(meta).length).toBeLessThanOrEqual(320)
  })

  it("maps lineage onto an existing character_race", () => {
    expect(lineageToCharacterRace("fae")).toBe("Elf")
    expect(lineageToCharacterRace("half-vampire")).toBe("Half-Elf")
    expect(lineageToCharacterRace("celestial")).toBe("Aasimar")
    expect(lineageToCharacterRace("shadowborn")).toBe("Human")
    expect(lineageToCharacterRace("tiefling")).toBe("Tiefling")
  })

  it("drops unknown features and caps at 3", () => {
    const parsed = parseAppearance({
      lineage: "fae",
      presentation: "feminine",
      build: "willowy",
      height: "tall",
      eyeShape: "glowing",
      hairLength: "long",
      hairStyle: "loose-waves",
      features: ["fae-wings", "horns", "freckles", "pointed-ears", "not-a-feature"],
      attire: "travel-cloak",
      vibe: "playful",
    })
    expect(parsed?.features).toEqual(["fae-wings", "horns", "freckles"])
  })

  it("rejects a broken appearance instead of inventing fields", () => {
    expect(parseAppearance({ lineage: "dragon" })).toBeUndefined()
  })

  it("summary names hair, eyes, and a feature when appearance is set", () => {
    const appearance = presetAppearance("wanderer")
    const meta = {
      gender: "woman" as const,
      pronouns: "she/her",
      hair: "Golden",
      eyes: "Amber",
      style: "Traveler's cloak",
      archetypeTitle: "The Wanderer",
      loveInterest: "anyone" as const,
      appearance,
    }
    const line = formatAppearanceSummary(meta)
    expect(line.toLowerCase()).toContain("golden")
    expect(line.toLowerCase()).toContain("half-vampire")
    expect(line.toLowerCase()).toContain("pointed ears")
    expect(line.length).toBeLessThanOrEqual(320)
    expect(line).not.toContain("lineage:")
  })

  it("stores meta prefix", () => {
    expect(CHARACTER_META_PREFIX).toBe("__char_meta:")
  })
})