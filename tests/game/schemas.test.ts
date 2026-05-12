import { describe, expect, it } from "vitest"
import { createCharacterSchema, joinGameSessionSchema, playerActionSchema } from "@/lib/game/schemas"

describe("game schemas", () => {
  const token = "a".repeat(64)

  it("accepts valid character creation input", () => {
    const parsed = createCharacterSchema.parse({
      playerToken: token,
      characterName: "Aria",
      characterClass: "Wizard",
      characterRace: "Elf",
      background: "Sage",
      alignment: "Neutral Good",
      spells: ["Mage Hand", "Shield"],
      strength: 8,
      dexterity: 14,
      constitution: 12,
      intelligence: 15,
      wisdom: 13,
      charisma: 10,
    })

    expect(parsed.characterName).toBe("Aria")
  })

  it("rejects untrusted action and join input", () => {
    expect(() => joinGameSessionSchema.parse({ sessionId: "bad", playerName: "" })).toThrow()
    expect(() =>
      playerActionSchema.parse({
        sessionId: "00000000-0000-4000-8000-000000000001",
        playerToken: token,
        action: "",
      }),
    ).toThrow()
  })
})
