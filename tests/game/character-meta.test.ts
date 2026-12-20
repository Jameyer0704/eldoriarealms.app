import { describe, expect, it } from "vitest"
import {
  CHARACTER_META_PREFIX,
  characterMetaFromConditions,
  defaultPronounsForGender,
  encodeCharacterMeta,
  formatAppearanceForPrompt,
  visibleConditions,
} from "@/lib/game/character-meta"

describe("character meta encoding", () => {
  it("round-trips appearance metadata in conditions without showing it as a game condition", () => {
    const meta = {
      gender: "woman" as const,
      pronouns: "she/her",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
      archetypeTitle: "The Enchantress",
      loveInterest: "anyone" as const,
    }
    const encoded = encodeCharacterMeta(["Blessed"], meta)
    expect(encoded).toHaveLength(2)
    expect(encoded[0]).toBe("Blessed")
    expect(encoded[1]?.startsWith(CHARACTER_META_PREFIX)).toBe(true)
    expect(characterMetaFromConditions(encoded)).toEqual(meta)
    expect(visibleConditions(encoded)).toEqual(["Blessed"])
    expect(formatAppearanceForPrompt(meta)).toContain("court gown")
  })

  it("round-trips accessoryId including None", () => {
    const none = {
      gender: "woman" as const,
      pronouns: "she/her",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
      archetypeTitle: "The Enchantress",
      accessoryId: null,
    }
    expect(characterMetaFromConditions(encodeCharacterMeta([], none))?.accessoryId).toBeNull()
    const scarf = { ...none, accessoryId: "acc-scarf" }
    expect(characterMetaFromConditions(encodeCharacterMeta([], scarf))?.accessoryId).toBe("acc-scarf")
  })

  it("maps gender to default pronouns", () => {
    expect(defaultPronounsForGender("man")).toBe("he/him")
    expect(defaultPronounsForGender("nonbinary")).toBe("they/them")
  })
})