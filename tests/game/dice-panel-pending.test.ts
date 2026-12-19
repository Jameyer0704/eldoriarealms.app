import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

const src = readFileSync("components/game/dice-panel-content.tsx", "utf8")

describe("dice panel pending check", () => {
  it("resolves pending checks via AnimatedPendingRoll and labels any extra die honestly", () => {
    expect(src).toMatch(/AnimatedPendingRoll/)
    expect(src).toMatch(/onAutoRoll/)
    expect(src).toMatch(/pendingDiceRoll/)
    expect(src).toMatch(/Free roll \(doesn/)
    expect(src).toMatch(/Practice rolls only/)
    expect(src.indexOf("Free roll")).toBeLessThan(src.indexOf("<DiceRoller"))
  })
})