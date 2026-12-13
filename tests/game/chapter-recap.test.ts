import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, milestoneForScore } from "@/lib/game/story-memory"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { buildChapterRecap, CHAPTER_RECAP_MIN_TURNS, shouldShowChapterRecap } from "@/lib/game/chapter-recap"

function actions(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    event_type: "player_action" as const,
    message: `**Mira:** Choice ${i + 1}`,
    player_id: "p1",
  }))
}

describe("chapter recap", () => {
  it("shows on the fourth turn and stays hidden once dismissed", () => {
    expect(CHAPTER_RECAP_MIN_TURNS).toBe(4)
    expect(shouldShowChapterRecap({ turnCount: 3, dismissed: false })).toBe(false)
    expect(shouldShowChapterRecap({ turnCount: 4, dismissed: false })).toBe(true)
    expect(shouldShowChapterRecap({ turnCount: 9, dismissed: true })).toBe(false)
  })

  it("builds three parts from memory, the focused player, and the log", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "women" })
    memory.scene = { ...memory.scene, where: "The Briarwood" }
    memory.quests = [
      {
        id: "side",
        title: "Side errand",
        kind: "side",
        status: "active",
        reward: "",
        objectives: [{ id: "a", text: "Ignore me", done: false }],
      },
      {
        id: "main",
        title: "Find the regular",
        kind: "main",
        status: "active",
        reward: "",
        objectives: [{ id: "b", text: "Ask who the cider was for", done: false }],
      },
    ]
    memory.companions = [
      {
        id: "c-low",
        name: "Ashfang",
        role: "wolf",
        recruited: true,
        affection: 1,
        romanceable: false,
      },
      {
        id: "c-high",
        name: "Kael Thornmantle",
        role: "smuggler",
        recruited: true,
        affection: 5,
        romanceable: true,
        primary: true,
      },
    ]
    const events = [
      ...actions(3),
      {
        event_type: "narration",
        message: encodeNarrationMessage("Rain ticks the glass. The stool stays empty.", ["Sit", "Stand"]),
        player_id: null,
      },
      { event_type: "player_action", message: "**Mira:** Check the yard", player_id: "p1" },
      { event_type: "player_action", message: "**Other:** A different road", player_id: "p2" },
    ]
    const recap = buildChapterRecap({
      memory,
      players: [
        { id: "p1", character_name: "Mira", location: "The yard" },
        { id: "p2", character_name: "Other", location: "The road" },
      ],
      events,
      focusPlayerId: "p1",
    })
    expect(recap.where).toBe("You are in The Briarwood.")
    expect(recap.unfinished).toMatch(/Find the regular/)
    expect(recap.unfinished).toMatch(/Ask who the cider was for/)
    expect(recap.unfinished).not.toMatch(/Side errand/)
    expect(recap.company).toMatch(/Kael Thornmantle has started to trust you/)
    expect(recap.company).toMatch(/You last chose: Check the yard/)
    expect(recap.company).not.toMatch(/A different road/)
    expect(milestoneForScore(5)).toBe("trust")
    expect(`${recap.where} ${recap.unfinished} ${recap.company}`).not.toMatch(/mature|nsfw|21\+|intimacy/i)
  })

  it("falls back to a resolved thread, then a narration, and strips the choice suffix", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    memory.scene = { ...memory.scene, where: "   " }
    memory.quests = []
    memory.companions = []
    memory.places = ["Rivervale"]
    memory.threads = [
      { id: "t1", title: "The warm cider", stakes: "Someone is missing.", status: "resolved" },
    ]
    const fromThread = buildChapterRecap({
      memory,
      players: [{ id: "p1", character_name: null, location: "Should not win" }],
      events: actions(4),
      focusPlayerId: "p1",
    })
    expect(fromThread.where).toBe("You are in Rivervale.")
    expect(fromThread.unfinished).toMatch(/The warm cider is settled/)
    expect(fromThread.company).toMatch(/You last chose: Choice 4/)

    memory.threads = []
    memory.places = []
    const fromNarration = buildChapterRecap({
      memory,
      players: [],
      events: [
        {
          event_type: "narration",
          message: "The door sticks. Then it gives.\n__choices__:[\"Push\",\"Wait\"]",
          player_id: null,
        },
      ],
    })
    expect(fromNarration.where).toBe("You are on a road the story has not named.")
    expect(fromNarration.unfinished).toBe("The last page said: The door sticks.")
    expect(fromNarration.company).toBe("No companion has taken the road with you yet.")
    expect(fromNarration.unfinished).not.toMatch(/__choices__|Push/)
  })

  it("uses the highest bond sentence without printing the milestone id", () => {
    const memory = createEmptyStoryMemory({ pronouns: "he/him", loveInterest: "anyone" })
    memory.companions = [
      {
        id: "c1",
        name: "Lyra Moonwhisper",
        role: "archivist",
        recruited: true,
        affection: 8,
        romanceable: true,
      },
    ]
    const recap = buildChapterRecap({ memory, players: [], events: [] })
    expect(recap.company.startsWith("Lyra Moonwhisper keeps your counsel.")).toBe(true)
    expect(recap.company).not.toMatch(/intimacy/)
  })
})