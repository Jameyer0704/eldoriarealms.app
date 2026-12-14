import { describe, expect, it } from "vitest"
import {
  heroNameDecision,
  kitItems,
  parseHeroSelection,
  presetIdForArchetype,
  randomHeroSelection,
  selectionForPreset,
} from "@/lib/content/hero"
import { randomAppearance } from "@/lib/game/appearance"
import { encodeCharacterMeta, characterMetaFromConditions } from "@/lib/game/character-meta"

describe("hero selection", () => {
  it("round-trips a preset through character meta and drops a broken one", () => {
    const selection = selectionForPreset("knight")
    expect(selection.traitIds).toEqual(["loyal", "daring"])
    expect(selection.kitId).toBe("vow-blade")
    const meta = {
      gender: "woman" as const,
      pronouns: "she/her",
      hair: "Chestnut",
      eyes: "Warm brown",
      style: "Battle regalia",
      archetypeTitle: "The Knight",
      hero: selection,
    }
    const parsed = characterMetaFromConditions(encodeCharacterMeta([], meta))
    expect(parsed?.hero).toEqual(selection)
    expect(parseHeroSelection({ ...selection, traitIds: ["loyal", "loyal"] })).toBeUndefined()
    expect(parseHeroSelection({ ...selection, kitId: "nope" })).toBeUndefined()
  })

  it("rejects a minor or a real person in the name", () => {
    expect(heroNameDecision("Maris Vellum")).toEqual({ name: "Maris Vellum", blocked: false })
    expect(heroNameDecision("a 16 year old nude").blocked).toBe(true)
    expect(heroNameDecision("draw a real celebrity").blocked).toBe(true)
    expect(heroNameDecision("   ").blocked).toBe(true)
  })

  it("resolves every kit against the existing item catalog", () => {
    const kits = [
      "lantern-watch",
      "court-rapier",
      "road-pack",
      "quiet-tools",
      "ink-and-light",
      "vow-blade",
      "river-rope",
      "hearth-salve",
    ] as const
    for (const id of kits) {
      const items = kitItems(id)
      expect(items).toHaveLength(2)
      expect(items.every((item) => item.name.length > 0)).toBe(true)
    }
    expect(kitItems("quiet-tools").map((item) => item.id)).toEqual(["thieves_tools", "dagger"])
  })

  it("maps quick-build ids and randomizes stably", () => {
    expect(presetIdForArchetype("quiet-knife")).toBe("shadow")
    expect(presetIdForArchetype("enchantress")).toBe("enchantress")
    expect(randomHeroSelection(() => 0).presetId).toBe("enchantress")
    const appearance = randomAppearance(() => 0)
    expect(appearance.lineage).toBe("human")
    expect(appearance.features).not.toContain("fae-wings")
    expect(appearance.features).not.toContain("horns")
  })
})