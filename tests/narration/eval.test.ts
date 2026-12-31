import { describe, expect, it, vi } from "vitest"
import { readFileSync } from "node:fs"
import { buildDmStablePrefix, buildDmSystemPrompt } from "@/lib/ai/dm-context"
import { buildNarrationStyleGuide } from "@/lib/ai/narration-style"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { LOOK_A_TAG } from "@/lib/game/narration/choices"
import { planNarrationPromptCache } from "@/lib/game/narration/cache"
import { summarizeOlderTurns } from "@/lib/game/narration/memory"
import { checkNarrationTurn } from "@/lib/game/narration/postcheck"
import { runNarrationTurn } from "@/lib/game/narration/pipeline"
import { splitChoicesFromDmText } from "@/lib/game/dm-choices"
import {
  CAEL_VOICE,
  HARBOR_FACTS,
  MANOR_RAIN_FACTS,
  PICKUP_FACTS,
  YSRA_VOICE,
} from "./fixtures/harbor-facts"
import {
  BEFORE_HARBOR_TURN,
  CONTRADICTORY_MANOR_TURN,
  GOLDEN_HARBOR_TURN,
  GOLDEN_MANOR_RAIN_TURN,
} from "./golden/harbor-ysra"

function evaluate(raw: string, facts = HARBOR_FACTS, present = [YSRA_VOICE], previous?: string) {
  const split = splitChoicesFromDmText(raw)
  return checkNarrationTurn({
    narration: split.narration,
    choices: split.choices,
    facts,
    previousNarration: previous,
    present,
  })
}

describe("offline narration eval harness", () => {
  it("never imports a live OpenAI client", () => {
    const harness = readFileSync("tests/narration/eval.test.ts", "utf8")
    expect(harness).not.toMatch(/from ["']openai["']/)
    expect(harness).not.toMatch(/api\.openai\.com/)
    expect(harness).toMatch(/vi\.fn/)
  })

  it("fails the before sample on format, ticks, cliches, and choice tags", () => {
    const result = evaluate(BEFORE_HARBOR_TURN)
    expect(result.ok).toBe(false)
    const codes = result.issues.map((issue) => issue.code)
    expect(codes).toEqual(expect.arrayContaining(["as-you-tick", "banned-phrase", "choice-tags"]))
  })

  it("passes the golden Harbor turn", () => {
    const result = evaluate(GOLDEN_HARBOR_TURN)
    expect(result.issues).toEqual([])
    expect(result.ok).toBe(true)
    const split = splitChoicesFromDmText(GOLDEN_HARBOR_TURN)
    expect(split.choices).toHaveLength(3)
    expect(split.choices.every((line) => LOOK_A_TAG.test(line))).toBe(true)
  })

  it("passes the golden rain-night manor turn and rejects a sunny contradiction", () => {
    const manor = evaluate(GOLDEN_MANOR_RAIN_TURN, MANOR_RAIN_FACTS, [CAEL_VOICE])
    expect(manor.issues).toEqual([])
    expect(manor.ok).toBe(true)
    const bad = evaluate(CONTRADICTORY_MANOR_TURN, MANOR_RAIN_FACTS, [CAEL_VOICE])
    expect(bad.ok).toBe(false)
    expect(bad.issues.some((issue) => issue.code === "contradiction")).toBe(true)
  })

  it("repairs contradictions, then regenerates with a mocked model when repair is not enough", async () => {
    const generate = vi.fn(async () => GOLDEN_MANOR_RAIN_TURN)
    const repaired = await runNarrationTurn({
      raw: CONTRADICTORY_MANOR_TURN,
      facts: MANOR_RAIN_FACTS,
      presentNpcs: [CAEL_VOICE],
    })
    expect(repaired.narration.toLowerCase()).not.toMatch(/\bsunny\b/)
    expect(repaired.narration.toLowerCase()).not.toMatch(/pick up/)
    expect(repaired.choices).toHaveLength(3)

    const regenerated = await runNarrationTurn({
      raw: "As you enter, a shiver runs down your spine.",
      facts: MANOR_RAIN_FACTS,
      presentNpcs: [CAEL_VOICE],
      generate,
      prompt: "mocked rewrite",
    })
    expect(generate).toHaveBeenCalledTimes(1)
    expect(generate.mock.calls.at(0)?.at(0)).toBe("mocked rewrite")
    expect(regenerated.regenerated).toBe(true)
    expect(regenerated.narration).toContain("Maren Manor")
    expect(regenerated.check.issues).toEqual([])
    expect(regenerated.check.ok).toBe(true)
  })

  it("requires a committed pickup to appear in the beat", async () => {
    const missing = await runNarrationTurn({
      raw: GOLDEN_HARBOR_TURN,
      facts: PICKUP_FACTS,
      presentNpcs: [YSRA_VOICE],
    })
    expect(missing.narration).toContain("Salt glass bead")
  })
})

describe("narration prompt quality", () => {
  it("asks PG-13 turns for BG3 voice, 2-3 paragraphs, and three tagged paths", () => {
    const pg = buildNarrationStyleGuide(false, "anyone")
    expect(pg).toContain("Baldur's Gate 3")
    expect(pg).toContain("2 to 3 short paragraphs")
    expect(pg).toContain('no "as you..." ticks')
    expect(pg).toContain("exactly 3 distinct actions")
    const mature = buildNarrationStyleGuide(true, "anyone")
    expect(mature).toContain("## NARRATION STYLE (mature fantasy romance)")
    expect(mature).toContain("Respect the content ceiling and require enthusiastic consent")
  })

  it("keeps a byte-stable cacheable prefix and injects continuity plus NPC voices", () => {
    const prefixA = buildDmStablePrefix({ mature: false })
    const prefixB = buildDmStablePrefix({ mature: false })
    expect(prefixA).toBe(prefixB)
    expect(planNarrationPromptCache(prefixA, "tail").cacheable).toBe(true)
    expect(prefixA).toContain("Persuasion · DC 12")
    expect(prefixA).toContain("exactly 3 distinct actions")

    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" })
    memory.scene.present = ["ysra_venn"]
    const prompt = buildDmSystemPrompt({
      mature: false,
      loveInterest: "anyone",
      memory,
      storySummary: "The names began to fade on the quay.",
      partyInfo: "- Hero",
      sessionName: "Eval",
      location: "Harbor Docks",
      identityLine: "Hero",
      mechanics: {
        skillBlock: "  Persuasion: +2",
        classFeatures: "  - none",
        profBonus: 2,
        strMod: 0,
        dexMod: 2,
        playerDying: false,
      },
    })
    expect(prompt).toContain("## NPC VOICES")
    expect(prompt).toContain("Ysra Venn")
    expect(prompt).toContain("## CONTINUITY")
    expect(prompt).toContain("PG-13")
  })

  it("summarizes older turns without a model call", () => {
    const turns = Array.from({ length: 8 }, (_, index) => ({
      role: (index % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `Beat ${index} on the Harbor Docks with Ysra Venn and the fading names.`,
    }))
    const { summary, recent } = summarizeOlderTurns(turns, 4)
    expect(recent).toHaveLength(4)
    expect(summary).toContain("Beat 0")
    expect(summary).not.toContain("Beat 7")
  })
})
