import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { characterRaceForCreateCharacter } from "@/lib/character-creator/character-race-for-save"
import { presetAppearance } from "@/lib/game/appearance"
import type { CharacterMeta } from "@/lib/game/character-meta"

const repoRoot = path.resolve(import.meta.dirname, "../..")

describe("character_race on createCharacter payloads", () => {
  it("prefers appearance lineage over archetype preset race (guided craft)", () => {
    const appearance = { ...presetAppearance("knight"), lineage: "tiefling" as const }
    const meta = { appearance } as CharacterMeta
    expect(characterRaceForCreateCharacter(meta, "Human")).toBe("Tiefling")
  })

  it("falls back to preset race when meta has no appearance", () => {
    expect(characterRaceForCreateCharacter(undefined, "Half-Elf")).toBe("Half-Elf")
  })

  it("guided creator saves the card race from the preset", () => {
    const src = readFileSync(path.join(repoRoot, "components/character-creator.tsx"), "utf8")
    expect(src).toContain("guidedPresetSaveFields(preset)")
    expect(src).toContain("character_race: saved.character_race")
    expect(src).not.toContain("characterRaceForCreateCharacter")
  })

  it("advanced creator passes the selected ancestry race", () => {
    const src = readFileSync(path.join(repoRoot, "components/character-creator/advanced-flow.tsx"), "utf8")
    expect(src).toContain("character_race: selectedRace")
  })

  it("keeps the saved race when an appearance restyle is saved", () => {
    const src = readFileSync(path.join(repoRoot, "app/actions/character-actions.ts"), "utf8")
    const start = src.indexOf("export async function updateCharacterAppearance")
    const block = src.slice(start)
    expect(block).toContain("encodeCharacterMeta")
    expect(block).not.toContain("character_race")
    expect(block).not.toContain("lineageToCharacterRace")
  })

  it("createCharacter applies bonuses from data.character_race, not lineage mapping", () => {
    const src = readFileSync(path.join(repoRoot, "app/actions/character-actions.ts"), "utf8")
    const start = src.indexOf("async function createHeroInSeat")
    const end = src.indexOf("export async function updateCharacter", start)
    const heroBlock = src.slice(start, end)
    expect(heroBlock).toContain("const resolvedRace = data.character_race")
    expect(heroBlock).not.toContain("lineageToCharacterRace(")
  })
})