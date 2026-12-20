import { describe, expect, it } from "vitest"
import { QUICK_START_PRESETS, STORY_ARCHETYPES } from "@/components/character-creator/story-archetypes"
import { metaFromArchetypePreset } from "@/lib/character-creator/meta-from-archetype"
import { formatAppearanceSummary } from "@/lib/game/appearance"

describe("quick-start hero look", () => {
  it("gives every preset a gender and pronouns that match the hero name", () => {
    const byLabel = Object.fromEntries(QUICK_START_PRESETS.map((preset) => [preset.label, preset]))
    expect(byLabel["Ser Roland"]?.gender).toBe("man")
    expect(byLabel["Ser Roland"]?.pronouns).toBe("he/him")
    expect(byLabel["Brother Aldric"]?.gender).toBe("man")
    expect(byLabel["Brother Aldric"]?.pronouns).toBe("he/him")
    expect(byLabel["Lady Vesper"]?.gender).toBe("woman")
    expect(byLabel["Mira Swiftfoot"]?.pronouns).toBe("she/her")
    expect(byLabel["Sylvara"]?.pronouns).toBe("she/her")
    expect(byLabel["Elariel"]?.pronouns).toBe("she/her")
  })

  it("writes Look text that matches the quick-start knight and cleric", () => {
    for (const archetype of STORY_ARCHETYPES) {
      const meta = metaFromArchetypePreset(archetype.id, archetype.title)
      const look = formatAppearanceSummary(meta)
      expect(meta.gender).toBe(archetype.preset.gender)
      expect(meta.pronouns).toBe(archetype.preset.pronouns)
      if (archetype.preset.gender === "man") {
        expect(look).toMatch(/\bman\b/)
        expect(look).not.toMatch(/\bwoman\b/)
      } else {
        expect(look).toMatch(/\bwoman\b/)
        expect(look).not.toMatch(/\bman\b/)
      }
    }
    const knight = formatAppearanceSummary(metaFromArchetypePreset("knight", "The Knight"))
    expect(knight).toMatch(/Human man/)
    expect(knight).not.toMatch(/woman/)
  })
})
