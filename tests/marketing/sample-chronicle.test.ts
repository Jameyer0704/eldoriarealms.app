import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  SAMPLE_TURN_PREVIEW,
  sampleChoiceById,
} from "@/lib/marketing/sample-chronicle"
import { starterScenarioById } from "@/lib/game/starter-scenarios"

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/).filter(Boolean)
}

describe("sample chronicle", () => {
  it("binds to briarwood-mystery with PG-13 copy", () => {
    expect(starterScenarioById(SAMPLE_TURN_PREVIEW.scenarioId)?.id).toBe("briarwood-mystery")
    expect(sentences(SAMPLE_TURN_PREVIEW.scene)).toHaveLength(2)
    for (const part of sentences(SAMPLE_TURN_PREVIEW.scene)) {
      expect(part.endsWith(".")).toBe(true)
      expect(part).not.toMatch(/…/)
    }

    const ids = SAMPLE_TURN_PREVIEW.choices.map((choice) => choice.id)
    expect(new Set(ids).size).toBe(3)
    expect(SAMPLE_TURN_PREVIEW.choices.map((choice) => choice.label)).toEqual([
      "Bold",
      "Clever",
      "Diplomatic",
    ])

    for (const choice of SAMPLE_TURN_PREVIEW.choices) {
      const parts = sentences(choice.outcome)
      expect(parts).toHaveLength(2)
      for (const part of parts) {
        expect(part.endsWith(".")).toBe(true)
      }
      expect(choice.roll.outcome).toBe("success")
      expect(choice.roll.total).toBe(choice.roll.natural + choice.roll.modifier)
      expect(choice.roll.natural).toBeGreaterThanOrEqual(1)
      expect(choice.roll.natural).toBeLessThanOrEqual(20)
    }

    expect(sampleChoiceById("bold")?.roll.natural).toBe(18)
    expect(sampleChoiceById("nope")).toBeUndefined()
    expect(sampleChoiceById(null)).toBeUndefined()

    const scenario = starterScenarioById("briarwood-mystery")!
    const blob = JSON.stringify(SAMPLE_TURN_PREVIEW)
    const banned = /mature|nsfw|21\+|18\+|adult/i
    expect(blob).not.toMatch(banned)
    expect(blob).not.toContain(scenario.publicSecret)
    expect(blob).not.toContain(scenario.openingGuidance)
    expect(blob).not.toContain(scenario.fallbackNarration)

    const source = fs.readFileSync(
      path.join(process.cwd(), "lib/marketing/sample-chronicle.ts"),
      "utf8",
    )
    expect(source).not.toMatch(banned)
    expect(source).not.toMatch(/generateText|fetch\(|Math\.random/)
  })
})