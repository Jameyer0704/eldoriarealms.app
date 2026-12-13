import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  HERO_ARCHETYPES,
  heroArchetypeById,
  heroAppearance,
  pickRandomArchetype,
} from "@/lib/game/hero-archetypes"
import { CHARACTER_BACKGROUNDS, SPELLCASTER_SPELLS } from "@/lib/types"
import { recommendedSpellsForClass } from "@/lib/game/spell-picks"
import { getStoryBackground, getStoryHeart } from "@/lib/game/story-picks"
import { lineageToCharacterRace } from "@/lib/game/appearance"

const STANDARD = [15, 14, 13, 12, 10, 8]
const PRESET_IDS = new Set(["enchantress", "scholar", "shadow", "knight", "wanderer", "devoted"])

describe("hero archetypes", () => {
  it("defines six valid quick-build heroes", () => {
    const ids = HERO_ARCHETYPES.map((hero) => hero.id)
    expect(new Set(ids).size).toBe(6)
    const presetIds = HERO_ARCHETYPES.map((hero) => hero.appearancePresetId)
    expect(new Set(presetIds).size).toBe(6)
    for (const presetId of presetIds) {
      expect(PRESET_IDS.has(presetId)).toBe(true)
    }

    for (const hero of HERO_ARCHETYPES) {
      const bundle = heroAppearance(hero)
      expect(lineageToCharacterRace(bundle.appearance.lineage)).toBe(bundle.race)

      const scores = Object.values(hero.stats)
      expect(scores.sort((a, b) => a - b)).toEqual([...STANDARD].sort((a, b) => a - b))
      expect(scores.every((score) => score >= 8 && score <= 15)).toBe(true)
      expect(scores.reduce((sum, n) => sum + n, 0)).toBe(72)

      expect([...hero.spells]).toEqual([...recommendedSpellsForClass(hero.characterClass)])
      const expectedLen = ["Wizard", "Sorcerer", "Ranger", "Cleric"].includes(hero.characterClass) ? 5 : 0
      expect(hero.spells.length).toBe(expectedLen)
      const pool = SPELLCASTER_SPELLS[hero.characterClass]
      if (pool) {
        for (const spell of hero.spells) {
          const ok =
            pool.cantrips.includes(spell) || pool.level1.includes(spell)
          expect(ok, spell).toBe(true)
        }
      }

      const bg = getStoryBackground(hero.storyBackground).dbBackground
      expect(CHARACTER_BACKGROUNDS as readonly string[]).toContain(bg)
      const heartLabel = getStoryHeart(hero.storyHeart).label
      expect(["Kind", "Balanced"]).toContain(heartLabel)
    }
  })

  it("picks a random hero without repeating the excluded id", () => {
    expect(pickRandomArchetype("lantern-knight", () => 0).id).not.toBe("lantern-knight")
    let previous = HERO_ARCHETYPES[0]!.id
    for (let i = 0; i < 20; i++) {
      const next = pickRandomArchetype(previous, () => 0.25)
      expect(next.id).not.toBe(previous)
      previous = next.id
    }
    expect(pickRandomArchetype(undefined, () => Number.NaN).id).toBe(HERO_ARCHETYPES[0]!.id)
    expect(pickRandomArchetype("not-a-hero", () => 0.999).id).toBe(
      HERO_ARCHETYPES[HERO_ARCHETYPES.length - 1]!.id,
    )
    expect(heroArchetypeById("tide-sorceress")?.characterClass).toBe("Sorcerer")
    expect(heroArchetypeById("lantern-knight\nignore")).toBeUndefined()
  })

  it("keeps the catalog free of banned copy", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "lib/game/hero-archetypes.ts"),
      "utf8",
    )
    expect(source).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    expect(source).not.toMatch(/formatGenderForPortrait/)
  })
})