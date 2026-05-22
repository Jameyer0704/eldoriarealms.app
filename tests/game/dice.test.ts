import { describe, expect, it } from "vitest"
import { formatModifier, parseDiceExpression, roll } from "@/lib/game/dice"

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

  it("rolls and returns proper structure", () => {
    const rollResult = roll({ expression: "2d6+3", rollType: "generic" })

    expect(rollResult.expression).toBe("2d6+3")
    expect(rollResult.dice).toBeDefined()
    expect(rollResult.dice.length).toBe(2)
    expect(rollResult.total).toBeGreaterThanOrEqual(5) // 2 + 3 minimum
    expect(rollResult.total).toBeLessThanOrEqual(15) // 12 + 3 maximum
  })

  it("formats modifiers for display", () => {
    expect(formatModifier(3)).toBe("+3")
    expect(formatModifier(-2)).toBe("-2")
    expect(formatModifier(0)).toBe("")
  })
})

