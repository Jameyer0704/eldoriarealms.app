import { describe, expect, it } from "vitest"
import {
  abilityModifier,
  armorClass,
  rollHitPointIncrease,
  shouldLevelUp,
  startingHitPoints,
  xpForNextLevel,
} from "@/lib/game/progression"

describe("progression rules", () => {
  it("calculates standard ability modifiers", () => {
    expect(abilityModifier(8)).toBe(-1)
    expect(abilityModifier(10)).toBe(0)
    expect(abilityModifier(15)).toBe(2)
  })

  it("derives starting hit points and armor class", () => {
    expect(startingHitPoints(14)).toBe(12)
    expect(armorClass(16, 2, 2)).toBe(17)
  })

  it("calculates level thresholds", () => {
    expect(xpForNextLevel(3)).toBe(3000)
    expect(shouldLevelUp(3, 2999)).toBe(false)
    expect(shouldLevelUp(3, 3000)).toBe(true)
    expect(shouldLevelUp(20, 999999)).toBe(false)
  })

  it("never returns less than one hit point on level up", () => {
    expect(rollHitPointIncrease(3, 6, () => 0)).toBe(1)
  })
})

