import { describe, expect, it } from "vitest"
import {
  classCombatProfile,
  expectedDamageMilli,
  simulateEncounter,
} from "@/lib/game/combat-balance"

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
  it("a rescue ends a losing encounter even when the simulation has rounds left", () => {
    const result = simulateEncounter({
      classId: "fighter",
      monsterName: "young dragon",
      level: 1,
      mode: "hard",
      seed: 8,
      maxRounds: 1000,
    })
    expect(result.playerWon).toBe(false)
    expect(result.playerHpLeft).toBe(1)
    expect(result.rounds).toBeLessThan(20)
  })

  it("gives cantrips and martial attacks their own tier upgrades", () => {
    expect(
      [4, 5, 10, 11, 16, 17].map((level) => classCombatProfile("wizard", level).diceCount),
    ).toEqual([1, 2, 2, 3, 3, 4])
    expect([4, 5, 11, 19, 20].map((level) => classCombatProfile("fighter", level).attacks)).toEqual(
      [1, 2, 3, 3, 4],
    )
    expect(classCombatProfile("ranger", 11).attacks).toBe(2)
  })

  it.each([5, 11, 17, 20])("keeps at-will damage within a threefold range at level %i", (level) => {
    const values = CLASS_IDS.map((classId) => {
      const p = classCombatProfile(classId, level)
      return p.attacks * expectedDamageMilli(p.attackBonus, 15, p.die, p.diceCount, p.damageMod)
    })
    expect(Math.max(...values)).toBeLessThan(3 * Math.min(...values))
  })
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

  it("an ogre outmatches a novice wizard but difficulty matters at level 5", () => {
    let noviceWins = 0
    let storyWins = 0
    let standardWins = 0
    let hardWins = 0
    for (let seed = 1; seed <= 500; seed++) {
      const base = { classId: "wizard", level: 5, monsterName: "ogre", seed, maxRounds: 30 }
      if (simulateEncounter({ ...base, level: 1, mode: "story" }).playerWon) noviceWins++
      if (simulateEncounter({ ...base, mode: "story" }).playerWon) storyWins++
      if (simulateEncounter({ ...base, mode: "standard" }).playerWon) standardWins++
      if (simulateEncounter({ ...base, mode: "hard" }).playerWon) hardWins++
    }
    expect(noviceWins).toBeLessThan(25)
    expect(storyWins).toBeGreaterThan(standardWins)
    expect(standardWins).toBeGreaterThan(hardWins)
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
