import { describe, expect, it } from "vitest"
import { buildDmChatHistory, buildDmSystemPrompt } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

describe("buildDmChatHistory", () => {
  it("maps player actions to user and narration to assistant, skipping duplicate current action", () => {
    const history = buildDmChatHistory(
      [
        { event_type: "narration", message: "Lanterns sway." },
        { event_type: "player_action", message: "**A:** I look around" },
        { event_type: "narration", message: "The inn door creaks." },
      ],
      "I look around",
      10,
    )
    expect(history.at(-1)).toEqual({ role: "assistant", content: "Lanterns sway." })
    expect(history.some((t) => t.role === "assistant" && t.content.includes("inn"))).toBe(true)
  })
})

describe("buildDmSystemPrompt", () => {
  it("includes world bible and memory without speaking for the player", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "women" })
    const prompt = buildDmSystemPrompt({
      mature: false,
      loveInterest: "women",
      memory,
      storySummary: "",
      partyInfo: "- Hero",
      sessionName: "Test",
      location: "Rivervale",
      identityLine: "Lyra",
      mechanics: {
        skillBlock: "  Stealth: +2",
        classFeatures: "  - Sneak Attack",
        profBonus: 2,
        strMod: 0,
        dexMod: 2,
        playerDying: false,
      },
    })
    expect(prompt).toMatch(/Hollow Crown/)
    expect(prompt).toMatch(/Never narrate the player/i)
    expect(prompt).toMatch(/Kael Thornmantle/)
  })
})