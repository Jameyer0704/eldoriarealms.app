import { describe, expect, it } from "vitest"
import { parseRollRequest } from "@/lib/game/roll-request"

describe("parseRollRequest", () => {
  // ── Positive cases ──────────────────────────────────────────────────────

  it("strips a trailing advantage marker", () => {
    const result = parseRollRequest("🎲 ROLL: d20+5 for Attack Roll with advantage (DC 12)")
    expect(result?.purpose).toBe("Attack Roll")
    expect(result?.dc).toBe(12)
    expect(result?.advantage).toBe(true)
    expect(result?.disadvantage).toBeUndefined()
  })

  it("parses canonical emoji form with DC in parens", () => {
    const result = parseRollRequest("🎲 ROLL: d20+5 for Attack Roll (DC 12)")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d20")
    expect(result!.sides).toBe(20)
    expect(result!.count).toBe(1)
    expect(result!.modifier).toBe(5)
    expect(result!.purpose).toBe("Attack Roll")
    expect(result!.dc).toBe(12)
  })

  it("parses explicit leading count with emoji and DC in parens", () => {
    const result = parseRollRequest("🎲 ROLL: 1d20+3 for a Stealth Check (DC 15)")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d20")
    expect(result!.sides).toBe(20)
    expect(result!.count).toBe(1)
    expect(result!.modifier).toBe(3)
    expect(result!.purpose).toBe("a Stealth Check")
    expect(result!.dc).toBe(15)
  })

  it("parses roll with no modifier and no DC", () => {
    const result = parseRollRequest("🎲 ROLL: d20 for Initiative")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d20")
    expect(result!.sides).toBe(20)
    expect(result!.count).toBe(1)
    expect(result!.modifier).toBe(0)
    expect(result!.purpose).toBe("Initiative")
    expect(result!.dc).toBeUndefined()
  })

  it("parses without emoji prefix", () => {
    const result = parseRollRequest("ROLL: 2d6 for damage")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("2d6")
    expect(result!.sides).toBe(6)
    expect(result!.count).toBe(2)
    expect(result!.modifier).toBe(0)
    expect(result!.purpose).toBe("damage")
    expect(result!.dc).toBeUndefined()
  })

  it("parses negative modifier", () => {
    const result = parseRollRequest("🎲 ROLL: d20-1 for Sleight of Hand")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d20")
    expect(result!.modifier).toBe(-1)
    expect(result!.purpose).toBe("Sleight of Hand")
    expect(result!.dc).toBeUndefined()
  })

  it("parses multi-die roll (2d6)", () => {
    const result = parseRollRequest("🎲 ROLL: 2d6+2 for Fireball Damage")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("2d6")
    expect(result!.sides).toBe(6)
    expect(result!.count).toBe(2)
    expect(result!.modifier).toBe(2)
    expect(result!.purpose).toBe("Fireball Damage")
  })

  it("parses bare DC without parentheses", () => {
    const result = parseRollRequest("🎲 ROLL: d20+2 for Perception DC 15")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d20")
    expect(result!.modifier).toBe(2)
    expect(result!.purpose).toBe("Perception")
    expect(result!.dc).toBe(15)
  })

  it("is case-insensitive for the ROLL keyword", () => {
    const result = parseRollRequest("roll: d8+1 for Healing")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d8")
    expect(result!.sides).toBe(8)
    expect(result!.modifier).toBe(1)
    expect(result!.purpose).toBe("Healing")
  })

  // ── Negative cases ──────────────────────────────────────────────────────

  it("returns null for a plain narration string", () => {
    expect(parseRollRequest("You enter the tavern and order a drink.")).toBeNull()
  })

  it("returns null for a string with no ROLL keyword", () => {
    expect(parseRollRequest("The goblin attacks you for 5 damage!")).toBeNull()
  })

  it("parses ROLL lines without the word for", () => {
    const result = parseRollRequest("🎲 ROLL: d20+2 Stealth (DC 14)")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d20")
    expect(result!.modifier).toBe(2)
    expect(result!.purpose).toBe("Stealth")
    expect(result!.dc).toBe(14)
  })

  it("parses markdown around the ROLL keyword", () => {
    const result = parseRollRequest("**ROLL:** d20+2 for Stealth")
    expect(result).not.toBeNull()
    expect(result!.purpose).toBe("Stealth")
    expect(result!.modifier).toBe(2)
  })

  it("treats Roll a skill check as a d20 request", () => {
    const result = parseRollRequest("Roll a Stealth check (DC 14)")
    expect(result).not.toBeNull()
    expect(result!.dice).toBe("d20")
    expect(result!.purpose).toBe("Stealth")
    expect(result!.dc).toBe(14)
  })
})
