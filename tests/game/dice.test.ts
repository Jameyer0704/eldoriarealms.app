import { describe, expect, it } from "vitest"
import { formatModifier, parseDiceExpression, rollDiceExpression } from "@/lib/game/dice"

describe("dice rules", () => {
  it("parses implicit and explicit dice counts", () => {
    expect(parseDiceExpression("d20")).toEqual({ count: 1, sides: 20 })
    expect(parseDiceExpression("2d6")).toEqual({ count: 2, sides: 6 })
  })

  it("rejects malformed dice expressions", () => {
    expect(() => parseDiceExpression("20")).toThrow("Invalid dice expression")
    expect(() => parseDiceExpression("0d6")).toThrow("Dice count")
    expect(() => parseDiceExpression("1d1")).toThrow("Dice sides")
  })

  it("rolls deterministically when a random source is supplied", () => {
    const roll = rollDiceExpression("2d6", 3, () => 0.5)

    expect(roll.results).toEqual([4, 4])
    expect(roll.total).toBe(11)
  })

  it("formats modifiers for display", () => {
    expect(formatModifier(3)).toBe("+3")
    expect(formatModifier(-2)).toBe("-2")
    expect(formatModifier(0)).toBe("")
  })
})

