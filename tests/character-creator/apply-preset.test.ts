import { describe, expect, it } from "vitest"
import { metaFromArchetypePreset } from "@/lib/character-creator/meta-from-archetype"
import { presetAppearance } from "@/lib/game/appearance"

describe("story archetype presets", () => {
  it("gives Knight and Wanderer distinct looks (not the default enchantress elf)", () => {
    const enchantress = presetAppearance("enchantress")
    const knight = presetAppearance("knight")
    const wanderer = presetAppearance("wanderer")

    expect(knight.attire).toBe("silver-armor")
    expect(knight.lineage).toBe("human")
    expect(wanderer.attire).toBe("travel-cloak")
    expect(wanderer.lineage).toBe("half-vampire")
    expect(enchantress.attire).toBe("court-gown")
    expect(enchantress.lineage).toBe("half-vampire")
  })

  it("ships preset appearance on quick-start meta for tideglass sessions", () => {
    const knightMeta = metaFromArchetypePreset("knight", "The Knight")
    expect(knightMeta.appearance?.attire).toBe("silver-armor")
    const wandererMeta = metaFromArchetypePreset("wanderer", "The Wanderer")
    expect(wandererMeta.appearance?.lineage).toBe("half-vampire")
  })
})