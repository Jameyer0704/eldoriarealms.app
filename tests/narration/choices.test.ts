import { describe, expect, it } from "vitest"
import {
  ensureThreePathChoices,
  formatChoiceLine,
  lookASkillTag,
  parseNarrationChoice,
} from "@/lib/game/narration/choices"
import { HARBOR_FACTS, YSRA_VOICE } from "./fixtures/harbor-facts"

describe("narration choices", () => {
  it("formats look A skill tags", () => {
    expect(lookASkillTag("Persuasion", 12)).toBe("Persuasion · DC 12")
  })

  it("parses heart/wit/risk lines with skill tags", () => {
    const choice = parseNarrationChoice("heart: Tell Ysra you will stay. [Persuasion · DC 12]", 0)
    expect(choice).toMatchObject({
      path: "romantic",
      stake: "heart",
      skill: "Persuasion",
      dc: 12,
      tag: "Persuasion · DC 12",
    })
  })

  it("always returns romantic, adventure, and tactical choices", () => {
    const choices = ensureThreePathChoices(["Look around"], HARBOR_FACTS, [YSRA_VOICE])
    expect(choices.map((choice) => choice.path)).toEqual(["romantic", "adventure", "tactical"])
    expect(choices.every((choice) => formatChoiceLine(choice).includes(choice.tag))).toBe(true)
    expect(new Set(choices.map((choice) => choice.text)).size).toBe(3)
  })
})
