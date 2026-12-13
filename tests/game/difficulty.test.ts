import { describe, expect, it } from "vitest"
import { parseStoryMemory, createEmptyStoryMemory } from "@/lib/game/story-memory"
import {
  parseDifficultyMode,
  recoverFromDefeat,
  scaleEnemyAc,
  scaleIncomingDamage,
  scaleXpGain,
} from "@/lib/game/difficulty"

describe("difficulty", () => {
  it("parses mode strings", () => {
    expect(parseDifficultyMode("story")).toBe("story")
    expect(parseDifficultyMode("Story")).toBe("standard")
    expect(parseDifficultyMode(undefined)).toBe("standard")
  })

  it("scales incoming damage", () => {
    expect(scaleIncomingDamage("story", 1)).toBe(1)
    expect(scaleIncomingDamage("story", 5)).toBe(2)
    expect(scaleIncomingDamage("hard", 4)).toBe(5)
    expect(scaleIncomingDamage("standard", 4)).toBe(4)
    expect(scaleIncomingDamage("story", 0)).toBe(0)
  })

  it("scales enemy AC", () => {
    expect(scaleEnemyAc("story", 15)).toBe(13)
    expect(scaleEnemyAc("story", 8)).toBe(8)
    expect(scaleEnemyAc("hard", 15)).toBe(17)
  })

  it("scales XP on hard", () => {
    expect(scaleXpGain("hard", 4)).toBe(5)
    expect(scaleXpGain("story", 4)).toBe(4)
  })

  it("story recovery at max HP 13", () => {
    const r = recoverFromDefeat({
      mode: "story",
      characterName: "Hero",
      maxHitPoints: 13,
      rescuesUsed: 0,
    })
    expect(r.hitPoints).toBe(3)
    expect(r.kind).toBe("rescue")
  })

  it("standard second wind then rescue", () => {
    const first = recoverFromDefeat({
      mode: "standard",
      characterName: "Hero",
      maxHitPoints: 13,
      rescuesUsed: 0,
    })
    expect(first.hitPoints).toBe(1)
    expect(first.kind).toBe("second-wind")

    const second = recoverFromDefeat({
      mode: "standard",
      characterName: "Hero",
      maxHitPoints: 13,
      rescuesUsed: 1,
    })
    expect(second.kind).toBe("rescue")
    expect(second.message).toContain("1 HP")
  })

  it("hard fall message", () => {
    const r = recoverFromDefeat({
      mode: "hard",
      characterName: "Hero",
      maxHitPoints: 20,
      rescuesUsed: 0,
    })
    expect(r.hitPoints).toBe(1)
    expect(r.message).toContain("victory is gone")
  })

  it("round-trips difficulty and rescues in story memory", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    base.player.difficulty = "hard"
    base.player.rescuesUsed = 2
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(base)))
    expect(parsed?.player.difficulty).toBe("hard")
    expect(parsed?.player.rescuesUsed).toBe(2)
  })
})