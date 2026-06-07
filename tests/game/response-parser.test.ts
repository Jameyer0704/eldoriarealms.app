import { describe, expect, it } from "vitest"
import { parseDMResponse } from "@/lib/game/response-parser"

describe("parseDMResponse", () => {
  // ── XP ──────────────────────────────────────────────────────────────────

  it("extracts xpGained and strips the tag from narration", () => {
    const input = "You slay the goblin and earn your reward. [XP_GAINED: 50]"
    const result = parseDMResponse(input)
    expect(result.xpGained).toBe(50)
    expect(result.narration).not.toContain("[XP_GAINED")
    expect(result.narration).toContain("You slay the goblin")
  })

  // ── Damage ───────────────────────────────────────────────────────────────

  it("extracts damageTaken and strips the tag from narration", () => {
    const input = "The orc's axe bites into your shoulder. [DAMAGE: 8]"
    const result = parseDMResponse(input)
    expect(result.damageTaken).toBe(8)
    expect(result.narration).not.toContain("[DAMAGE")
    expect(result.narration).toContain("orc's axe")
  })

  // ── Heal ─────────────────────────────────────────────────────────────────

  it("extracts healed and strips the tag from narration", () => {
    const input = "The cleric's prayer washes over you. [HEAL: 10]"
    const result = parseDMResponse(input)
    expect(result.healed).toBe(10)
    expect(result.narration).not.toContain("[HEAL")
    expect(result.narration).toContain("cleric's prayer")
  })

  // ── Gold gained ──────────────────────────────────────────────────────────

  it("extracts goldGained and strips the tag from narration", () => {
    const input = "The merchant pays you handsomely. [GOLD_GAINED: 50]"
    const result = parseDMResponse(input)
    expect(result.goldGained).toBe(50)
    expect(result.goldLost).toBe(0)
    expect(result.narration).not.toContain("[GOLD_GAINED")
    expect(result.narration).toContain("merchant pays you")
  })

  // ── Gold lost ────────────────────────────────────────────────────────────

  it("extracts goldLost and strips the tag from narration", () => {
    const input = "You pay the innkeeper for a room. [GOLD_LOST: 5]"
    const result = parseDMResponse(input)
    expect(result.goldLost).toBe(5)
    expect(result.goldGained).toBe(0)
    expect(result.narration).not.toContain("[GOLD_LOST")
    expect(result.narration).toContain("pay the innkeeper")
  })

  // ── Location ─────────────────────────────────────────────────────────────

  it("extracts newLocation and strips the tag from narration", () => {
    const input = "After a long march you arrive at the gates of the city. [LOCATION: Stormhaven]"
    const result = parseDMResponse(input)
    expect(result.newLocation).toBe("Stormhaven")
    expect(result.narration).not.toContain("[LOCATION")
    expect(result.narration).toContain("After a long march")
  })

  // ── Item gained ──────────────────────────────────────────────────────────

  it("extracts itemsGained and strips the tag from narration", () => {
    const input = "Amid the rubble you find a gleaming blade. [ITEM_GAINED: Iron Sword, type:weapon, value:15]"
    const result = parseDMResponse(input)
    expect(result.itemsGained).toHaveLength(1)
    expect(result.itemsGained[0].name).toBe("Iron Sword")
    expect(result.itemsGained[0].type).toBe("weapon")
    expect(result.itemsGained[0].value).toBe(15)
    expect(result.narration).not.toContain("[ITEM_GAINED")
    expect(result.narration).toContain("gleaming blade")
  })

  // ── Dice roll requested ──────────────────────────────────────────────────

  it("populates diceRollRequested for a 🎲 ROLL line", () => {
    const input = "The guard blocks your path. Can you bluff your way through?\n🎲 ROLL: d20+3 for Deception Check (DC 14)"
    const result = parseDMResponse(input)
    expect(result.diceRollRequested).not.toBeUndefined()
    expect(result.diceRollRequested!.expression).toBe("d20")
    expect(result.diceRollRequested!.purpose).toBe("Deception Check")
    expect(result.diceRollRequested!.dc).toBe(14)
  })

  // ── No tags — clean narration passthrough ────────────────────────────────

  it("returns the full text unchanged when no tags are present", () => {
    const input = "You enter the tavern and order a drink. The bard strums a merry tune."
    const result = parseDMResponse(input)
    expect(result.narration).toBe(input)
    expect(result.xpGained).toBe(0)
    expect(result.damageTaken).toBe(0)
    expect(result.healed).toBe(0)
    expect(result.goldGained).toBe(0)
    expect(result.goldLost).toBe(0)
    expect(result.itemsGained).toHaveLength(0)
    expect(result.newLocation).toBeUndefined()
    expect(result.diceRollRequested).toBeUndefined()
  })

  // ── Multiple tags of the same type accumulate ────────────────────────────

  it("accumulates multiple XP_GAINED tags in a single response", () => {
    const input = "You defeat the goblin. [XP_GAINED: 30] You find a hidden cache. [XP_GAINED: 20]"
    const result = parseDMResponse(input)
    expect(result.xpGained).toBe(50)
    expect(result.narration).not.toContain("[XP_GAINED")
  })

  it("accumulates multiple GOLD_GAINED tags in a single response", () => {
    const input = "The merchant pays you. [GOLD_GAINED: 10] The guard tips you. [GOLD_GAINED: 5]"
    const result = parseDMResponse(input)
    expect(result.goldGained).toBe(15)
    expect(result.narration).not.toContain("[GOLD_GAINED")
  })

  it("accumulates multiple DAMAGE tags in a single response", () => {
    const input = "The orc hits. [DAMAGE: 5] The arrow finds you. [DAMAGE: 3]"
    const result = parseDMResponse(input)
    expect(result.damageTaken).toBe(8)
  })

  // ── Mixed tags in one response ───────────────────────────────────────────

  it("handles multiple different tag types in one response", () => {
    const input = "You defeat the troll and earn glory. [XP_GAINED: 100] [GOLD_GAINED: 25] [ITEM_GAINED: Iron Shield, type:armor, value:20] [LOCATION: Stormhaven]"
    const result = parseDMResponse(input)
    expect(result.xpGained).toBe(100)
    expect(result.goldGained).toBe(25)
    expect(result.itemsGained).toHaveLength(1)
    expect(result.itemsGained[0].name).toBe("Iron Shield")
    expect(result.newLocation).toBe("Stormhaven")
    expect(result.narration).not.toContain("[XP_GAINED")
    expect(result.narration).not.toContain("[GOLD_GAINED")
    expect(result.narration).not.toContain("[ITEM_GAINED")
    expect(result.narration).not.toContain("[LOCATION")
    expect(result.narration).toContain("You defeat the troll")
  })

  // ── 🎲 ROLL line remains in narration (not stripped) ─────────────────────
  // parseDMResponse only strips [TAG] brackets; the roll line is intentionally
  // left in narration so UI components can detect it.

  it("leaves the 🎲 ROLL line in narration (only TAG brackets are stripped)", () => {
    const rollLine = "🎲 ROLL: d20+3 for Deception Check (DC 14)"
    const input = `The guard blocks your path.\n${rollLine}`
    const result = parseDMResponse(input)
    // diceRollRequested should be populated
    expect(result.diceRollRequested).not.toBeUndefined()
    // The roll line stays in narration since the parser only removes [TAG] patterns
    expect(result.narration).toContain(rollLine)
  })
})
