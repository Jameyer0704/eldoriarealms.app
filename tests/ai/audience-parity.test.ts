import { describe, expect, it } from "vitest"
import {
  HERO_AND_ROMANCE_FRAMING_BLOCK,
  buildHeroNarratorFraming,
  buildNarratorAudienceParityPrompt,
  genderNeutralRomanceFramingBlock,
} from "@/lib/ai/audience-parity"
import { BRENNA_KESTREL, SABLE_MARR } from "@/lib/world/cast/brenna-sable"

describe("audience parity narrator framing", () => {
  it("includes the verbatim gender-neutral drop-in block", () => {
    const block = genderNeutralRomanceFramingBlock()
    expect(block).toBe(HERO_AND_ROMANCE_FRAMING_BLOCK)
    expect(block).toContain("## HERO AND ROMANCE FRAMING")
    expect(block).toContain("Never write the hero's words, thoughts or feelings.")
    expect(block).not.toMatch(/\b(she is always|he is always)\b/i)
  })

  it("builds hero-specific framing from pronouns", () => {
    expect(buildHeroNarratorFraming({ pronouns: "they/them", gender: "nonbinary" })).toMatch(
      /they\/them/,
    )
    expect(buildHeroNarratorFraming({ pronouns: "he/him" })).toMatch(/he\/him/)
    const full = buildNarratorAudienceParityPrompt({
      pronouns: "she/her",
      gender: "woman",
      heroName: "Mira",
    })
    expect(full).toContain("she/her")
    expect(full).toContain("Mira")
    expect(full).toContain(HERO_AND_ROMANCE_FRAMING_BLOCK)
  })

  it("defaults missing hero pronouns to they/them", () => {
    expect(buildHeroNarratorFraming({ pronouns: "   " })).toContain("Hero pronouns: they/them.")
    expect(buildHeroNarratorFraming({ pronouns: "" })).not.toContain("she/her")
  })
})

describe("Brenna and Sable cast exports", () => {
  it("exports two female romance leads for parity", () => {
    expect(BRENNA_KESTREL.id).toBe("brenna_kestrel")
    expect(SABLE_MARR.id).toBe("sable_marr")
    expect(BRENNA_KESTREL.gender).toBe("woman")
    expect(SABLE_MARR.romanceable).toBe(true)
    expect(BRENNA_KESTREL.region).toBe("Frosthold")
    expect(SABLE_MARR.region).toBe("Emberforge")
  })
})