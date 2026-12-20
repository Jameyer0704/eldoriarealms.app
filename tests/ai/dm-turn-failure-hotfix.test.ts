import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { narrationProviderOptions, openRouterReasoningOptions } from "@/lib/ai/openrouter-reasoning"
import { isDmFailureNotice, unansweredFailureIds } from "@/lib/game/dm-turn-void"

describe("OpenRouter reasoning is disabled for DeepSeek V4 narration", () => {
  it("turns reasoning off for deepseek/deepseek-v4-flash (default effort high)", () => {
    expect(openRouterReasoningOptions("deepseek/deepseek-v4-flash")).toEqual({
      openai: { reasoningEffort: "none" },
    })
  })

  it("leaves non-reasoning OpenRouter models unchanged", () => {
    expect(openRouterReasoningOptions("mistralai/mistral-nemo")).toBeUndefined()
    expect(openRouterReasoningOptions("cognitivecomputations/dolphin-mistral-24b-venice-edition")).toBeUndefined()
  })

  it("keeps xAI options on xAI routes and applies the OpenRouter fix on OpenRouter routes", () => {
    const xai = { xai: { reasoningEffort: "low" as const } }
    expect(narrationProviderOptions({ provider: "xai", modelName: "grok-4.20-0309-non-reasoning" }, undefined)).toBeUndefined()
    expect(narrationProviderOptions({ provider: "xai", modelName: "grok" }, xai)).toBe(xai)
    expect(narrationProviderOptions({ provider: "openrouter", modelName: "deepseek/deepseek-v4-flash" }, undefined)).toEqual({
      openai: { reasoningEffort: "none" },
    })
  })
})

const row = (id: string, event_type: string, message: string, player_id: string | null = null) => ({
  id,
  event_type,
  message,
  player_id,
})

describe("failed DM turns never stay in the story log", () => {
  const legacy = "⚠️ The Dungeon Master is momentarily unavailable. Please try your action again."

  it("recognises legacy failure notices", () => {
    expect(isDmFailureNotice({ event_type: "system", message: legacy })).toBe(true)
    expect(isDmFailureNotice({ event_type: "system", message: "**Short rest:** ok" })).toBe(false)
    expect(isDmFailureNotice({ event_type: "narration", message: legacy })).toBe(false)
  })

  it("drops the failed player line and stacked legacy notices after the last narration", () => {
    const events = [
      row("n1", "narration", "Earlier beat."),
      row("a1", "player_action", "**Elariel:** I look around.", "p1"),
      row("s1", "system", legacy),
      row("a2", "player_action", "**Elariel:** I look around.", "p1"),
      row("s2", "system", legacy),
    ]
    expect(unansweredFailureIds(events, "p1")).toEqual(["a1", "s1", "a2", "s2"])
  })

  it("keeps answered turns, other players' lines and dice rolls", () => {
    const events = [
      row("a0", "player_action", "**Elariel:** Answered.", "p1"),
      row("n1", "narration", "Reply."),
      row("a1", "player_action", "**Other:** waits", "p2"),
      row("d1", "dice_roll", "You rolled 11 + 6 hiding!", "p1"),
    ]
    expect(unansweredFailureIds(events, "p1")).toEqual([])
  })

  it("with a pending dice check, clears only legacy notices", () => {
    const events = [
      row("n1", "narration", "Reply."),
      row("a1", "player_action", "**Elariel:** I sneak.", "p1"),
      row("d1", "dice_roll", "roll", "p1"),
      row("s1", "system", legacy),
    ]
    expect(unansweredFailureIds(events, "p1", { legacyNoticesOnly: true })).toEqual(["s1"])
  })

  it("the engine no longer writes the unavailable message to the log", () => {
    const src = readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(src).not.toMatch(/momentarily unavailable/)
    expect(src).toContain("clearFailedAttemptForRetry(session_id, player.id)")
  })
})
