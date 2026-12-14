import { describe, expect, it } from "vitest"
import { formatPlaceForPrompt, PLACES, resolvePlace } from "@/lib/content/places"
import { formatWorldBibleForPrompt } from "@/lib/world/eldoria-bible"
import { selectionForPreset } from "@/lib/content/hero"
import { presetAppearance, presetLegacyLook } from "@/lib/game/appearance"
import { formatPromptHeroCard } from "@/lib/game/prompt-hero-card"
import { buildDmSystemPrompt } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

describe("release 2 and 3 caps", () => {
  it("locks the hero card and the place packet", () => {
    const look = presetLegacyLook("enchantress")
    const card = formatPromptHeroCard("Maris", {
      gender: "woman",
      pronouns: "she/her",
      hair: look.hair,
      eyes: look.eyes,
      style: look.style,
      archetypeTitle: "The Enchantress",
      loveInterest: "anyone",
      appearance: presetAppearance("enchantress"),
      hero: selectionForPreset("enchantress"),
    })
    expect(card.length).toBeLessThanOrEqual(400)
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: card,
      pacingNote: "Slow-burn tension",
    })
    const prompt = buildDmSystemPrompt({
      mature: false,
      loveInterest: "anyone",
      memory,
      storySummary: "",
      partyInfo: "- Maris",
      sessionName: "The Sunken Court",
      location: "The Wolf Yard",
      identityLine: "Maris (she/her, woman) The Enchantress",
      mechanics: {
        skillBlock: "  Persuasion: +4",
        classFeatures: "  - Spellcasting",
        profBonus: 2,
        strMod: 0,
        dexMod: 2,
        playerDying: false,
      },
    })
    expect(prompt).not.toContain("HOW THE HERO LOOKS")
    expect(prompt).not.toContain("Story look:")
    expect(prompt.split(card).length - 1).toBe(1)
    expect(prompt).toContain("The Wolf Yard")
    expect(prompt).not.toContain("The Shifting Path")
    expect(formatWorldBibleForPrompt("The Wolf Yard").length).toBeLessThanOrEqual(900)
    for (const place of PLACES) {
      expect(formatPlaceForPrompt(place).length).toBeLessThanOrEqual(500)
    }
    expect(resolvePlace(undefined).id).toBe("rivervale.lantern-bridge")
    expect(Math.ceil(prompt.length / 4)).toBeLessThanOrEqual(8350)
  })

  it("keeps narration input within 8670 tokens when library memory is cited", () => {
    const look = presetLegacyLook("enchantress")
    const card = formatPromptHeroCard("Maris", {
      gender: "woman",
      pronouns: "she/her",
      hair: look.hair,
      eyes: look.eyes,
      style: look.style,
      archetypeTitle: "The Enchantress",
      loveInterest: "anyone",
      appearance: presetAppearance("enchantress"),
      hero: selectionForPreset("enchantress"),
    })
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: card,
      pacingNote: "Slow-burn tension",
    })
    memory.heldItemIds = ["lantern_bullseye", "potion_of_healing", "healers_kit"]
    memory.knownPowerIds = ["rivervale_bridge_light", "rivervale_ferry_silence"]
    memory.activeQuestId = "rivervale_lantern_debt"
    memory.npcs = [
      ...memory.npcs,
      {
        id: "kael_rivervale",
        name: "Kael Thorn",
        role: "Scout",
        voice: "dry",
        want: "truth",
        secret: "hidden",
        gender: "man",
        romanceable: true,
        affection: 2,
        disposition: "wary",
        lastSeen: "bridge",
      },
    ]
    memory.scene.present = ["Kael Thorn"]
    const prompt = buildDmSystemPrompt({
      mature: false,
      loveInterest: "anyone",
      memory,
      storySummary: "",
      partyInfo: "- Maris",
      sessionName: "The Sunken Court",
      location: "The Wolf Yard",
      identityLine: "Maris (she/her, woman) The Enchantress",
      mechanics: {
        skillBlock: "  Persuasion: +4",
        classFeatures: "  - Spellcasting",
        profBonus: 2,
        strMod: 0,
        dexMod: 2,
        playerDying: false,
      },
    })
    expect(Math.ceil(prompt.length / 4)).toBeLessThanOrEqual(8670)
  })
})