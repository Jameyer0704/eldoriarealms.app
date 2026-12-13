import { describe, expect, it } from "vitest"
import { classCombatProfile, expectedDamageMilli, simulateEncounter } from "@/lib/game/combat-balance"

const CLASS_IDS = [
  "fighter",
  "wizard",
  "rogue",
  "cleric",
  "ranger",
  "barbarian",
  "bard",
  "druid",
  "monk",
  "paladin",
  "sorcerer",
  "warlock",
]

describe("combat-balance", () => {
  it("golden expected damage milli", () => {
    expect(expectedDamageMilli(5, 15, 8, 1, 3)).toBe(4350)
  })

  it("simulateEncounter is deterministic", () => {
    const input = {
      mode: "standard" as const,
      classId: "fighter",
      level: 1,
      monsterName: "goblin",
      seed: 19,
    }
    expect(simulateEncounter(input)).toEqual(simulateEncounter(input))
  })

  it("story mode wins more than hard vs ogre", () => {
    let storyWins = 0
    let standardWins = 0
    let hardWins = 0
    for (let seed = 1; seed <= 100; seed++) {
      const base = { classId: "wizard", level: 1, monsterName: "ogre", seed, maxRounds: 30 }
      if (simulateEncounter({ ...base, mode: "story" }).playerWon) storyWins++
      if (simulateEncounter({ ...base, mode: "standard" }).playerWon) standardWins++
      if (simulateEncounter({ ...base, mode: "hard" }).playerWon) hardWins++
    }
    expect(storyWins).toBeGreaterThanOrEqual(standardWins)
    expect(standardWins).toBeGreaterThanOrEqual(hardWins)
    expect(storyWins).toBeGreaterThan(hardWins)
  })

  it("level 1 classes win goblin often on standard", () => {
    for (const classId of CLASS_IDS) {
      let wins = 0
      for (let seed = 1; seed <= 40; seed++) {
        if (
          simulateEncounter({
            mode: "standard",
            classId,
            level: 1,
            monsterName: "goblin",
            seed,
          }).playerWon
        ) {
          wins++
        }
      }
      expect(wins).toBeGreaterThanOrEqual(16)
    }
  })

  it("fighter struggles against young dragon on hard", () => {
    let wins = 0
    for (let seed = 1; seed <= 40; seed++) {
      if (
        simulateEncounter({
          mode: "hard",
          classId: "fighter",
          level: 1,
          monsterName: "young dragon",
          seed,
          maxRounds: 12,
        }).playerWon
      ) {
        wins++
      }
    }
    expect(wins).toBeLessThanOrEqual(10)
  })

  it("level 11 story mode beats goblin reliably", () => {
    for (const classId of CLASS_IDS) {
      let wins = 0
      for (let seed = 1; seed <= 20; seed++) {
        if (
          simulateEncounter({
            mode: "story",
            classId,
            level: 11,
            monsterName: "goblin",
            seed,
          }).playerWon
        ) {
          wins++
        }
      }
      expect(wins).toBeGreaterThanOrEqual(18)
    }
  })

  it("level 1 DPR spread is bounded", () => {
    const values = CLASS_IDS.map((classId) => {
      const p = classCombatProfile(classId, 1)
      return expectedDamageMilli(p.attackBonus, 15, p.die, p.diceCount, p.damageMod)
    })
    expect(Math.max(...values)).toBeLessThanOrEqual(3 * Math.min(...values))
  })
})