import { describe, expect, it } from "vitest"
import { bestiary, exactStats } from "@/app/bestiary/catalog"
import { lookupMonster } from "@/lib/game/monsters"

describe("bestiary reference data", () => {
  it("covers each standard creature once, including zero and fractional ratings", () => {
    expect(bestiary.map((entry) => entry.name).sort()).toEqual([
      "bandit",
      "bugbear",
      "cultist",
      "dire wolf",
      "ghoul",
      "gnoll",
      "goblin",
      "hobgoblin",
      "kobold",
      "ogre",
      "orc",
      "owlbear",
      "rat",
      "skeleton",
      "spider",
      "troll",
      "wight",
      "wolf",
      "wraith",
      "young dragon",
      "zombie",
    ])
    for (const entry of bestiary) {
      const stats = lookupMonster(entry.name)!
      expect(entry).toMatchObject(stats)
      expect(entry).not.toBe(stats)
      expect(entry.note.trim()).not.toBe("")
    }
  })

  it("rejects an unknown or partial match instead of publishing another creature's stats", () => {
    expect(exactStats("gelatinous bureaucrat")).toBeNull()
    expect(exactStats("frost wolf")).toBeNull()
    expect(exactStats("moon jelly")).toBeNull()
    expect(exactStats("dire wolf")).toMatchObject({
      name: "dire wolf",
      ac: 14,
      avgHp: 37,
      hitDice: "5d10+10",
      cr: 1,
    })
  })
})
