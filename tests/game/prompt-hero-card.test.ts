import { describe, expect, it } from "vitest"
import { selectionForPreset } from "@/lib/content/hero"
import { presetAppearance, presetLegacyLook } from "@/lib/game/appearance"
import type { CharacterMeta } from "@/lib/game/character-meta"
import { formatPromptHeroCard, heroMemoryFields } from "@/lib/game/prompt-hero-card"

function metaFor(presetId: string, love: CharacterMeta["loveInterest"] = "anyone"): CharacterMeta {
  const look = presetLegacyLook(presetId)
  return {
    gender: "woman",
    pronouns: "she/her",
    hair: look.hair,
    eyes: look.eyes,
    skinTone: look.skinTone,
    palette: look.palette,
    style: look.style,
    archetypeTitle: presetId,
    loveInterest: love,
    appearance: presetAppearance(presetId),
    hero: selectionForPreset(presetId),
  }
}

describe("prompt hero card", () => {
  it("keeps a full enchantress card within 400 characters and omits unused options", () => {
    const card = formatPromptHeroCard("Maris", metaFor("enchantress"))
    expect(card.length).toBeLessThanOrEqual(400)
    expect(card.endsWith("…")).toBe(false)
    expect(card).toContain("Voice: lilting")
    expect(card).toContain("Traits: proud, gentle")
    expect(card).toContain("Fears a secret said in a hall")
    expect(card).toContain("Wants their name kept")
    expect(card).toContain("Left a masked court")
    expect(card).toContain("Kit: rapier and lute")
    expect(card).toContain("Drawn to anyone")
    expect(card).toContain("Pace: Slow-burn tension")
    expect(card).toContain("Trust before a kiss.")
    expect(card).not.toContain("watchful")
    expect(card).not.toContain("lantern and healer's kit")
    expect(card).not.toContain("dressed in")
    expect(card).not.toContain("outfit vibe")
  })

  it("keeps a saved race when the doll lineage is only a fallback", () => {
    const meta = metaFor("enchantress")
    meta.appearance = { ...meta.appearance!, lineage: "human" }
    const card = formatPromptHeroCard("Bruna", meta, "Dwarf")
    expect(card).toContain("dwarf")
    expect(card).not.toContain("human")
  })

  it("gives two kits two different cards", () => {
    const knight = formatPromptHeroCard("Rowan", metaFor("knight"))
    const shadow = formatPromptHeroCard("Sable", metaFor("shadow"))
    expect(knight).toContain("Kit: a longsword and a holy symbol")
    expect(shadow).toContain("Kit: thieves' tools and a dagger")
    expect(knight).not.toContain("thieves' tools and a dagger")
    expect(shadow).not.toContain("a longsword and a holy symbol")
  })

  it("seeds memory with the card and the existing slow-burn label", () => {
    const fields = heroMemoryFields("Maris", metaFor("enchantress", "women"))
    expect(fields.lookVibe?.length).toBeLessThanOrEqual(400)
    expect(fields.pacingNote).toBe("Slow-burn tension")
    expect(fields.lookVibe).toContain("Drawn to women")
  })
})