import { describe, expect, it } from "vitest"
import { buildDmChatHistory, buildDmSystemPrompt } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { syncRelationshipJournal } from "@/lib/game/relationship-arcs"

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

  it("tells the DM the hero's look without dumping JSON", () => {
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
      appearanceSummary:
        "A tall fae woman with golden hair, amber eyes, and fae wings, in a travel cloak.",
      companionCue: "Kael Thornmantle, smuggler, vibe guarded",
      mechanics: {
        skillBlock: "  Stealth: +2",
        classFeatures: "  - Sneak Attack",
        profBonus: 2,
        strMod: 0,
        dexMod: 2,
        playerDying: false,
      },
    })
    expect(prompt).toContain("HOW THE HERO LOOKS")
    expect(prompt).toContain("golden hair")
    expect(prompt).toContain("Kael Thornmantle")
    expect(prompt).not.toContain('"lineage"')
  })

  it("focuses the bible on Frosthold instead of listing every realm", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "women" })
    const prompt = buildDmSystemPrompt({
      mature: false,
      loveInterest: "women",
      memory,
      storySummary: "",
      partyInfo: "- Hero",
      sessionName: "Test",
      location: "Frosthold",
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
    expect(prompt).toContain("## ELDORIA (focused)")
    expect(prompt).not.toContain("## ELDORIA (setting bible)")
    const bibleBlock = prompt.split("## STORY MEMORY")[0] ?? ""
    expect(bibleBlock).toMatch(/Current region focus/)
    expect(bibleBlock).toMatch(/Frosthold/)
    expect(bibleBlock).not.toMatch(/Silkwood/)
  })

  it("includes a confession cue without leaking NPC secrets", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.npcs = memory.npcs.map((n) =>
      n.id === "lyra_silvergale" ? { ...n, affection: 8, trust: 5, tension: 0 } : n,
    )
    const withJournal = syncRelationshipJournal(memory)
    const prompt = buildDmSystemPrompt({
      mature: false,
      loveInterest: "anyone",
      memory: withJournal,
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
    expect(prompt).toContain("CONFESSION Lyra Moonwhisper")
    expect(prompt).toContain("Do not force it")
    expect(prompt).not.toContain("erased records")
  })
})