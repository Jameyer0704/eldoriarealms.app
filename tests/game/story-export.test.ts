import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { buildStoryBook, storyBookFilename } from "@/lib/game/story-export"

describe("story book export", () => {
  it("keeps narration, choices, actions, and journal highlights", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.facts = ["You promised Gran Hesk you would look upstairs."]
    const md = buildStoryBook({
      title: "The Briarwood Mystery",
      memory,
      events: [
        {
          event_type: "narration",
          message: encodeNarrationMessage("Rain on the windows.", ["Check the yard", "Sit down"]),
          created_at: "2026-01-01T00:00:00.000Z",
        },
        {
          event_type: "player_action",
          message: "Mira: I check the yard.",
          created_at: "2026-01-01T00:01:00.000Z",
        },
        {
          event_type: "moderation_report",
          message: "user-secret-id harassment",
          created_at: "2026-01-01T00:02:00.000Z",
        },
        {
          event_type: "system",
          message: "STORY_INIT_LOCK",
          created_at: "2026-01-01T00:03:00.000Z",
        },
        {
          event_type: "dice_roll",
          message: "d20=19",
          created_at: "2026-01-01T00:04:00.000Z",
        },
      ],
    })
    expect(md.startsWith("# The Briarwood Mystery")).toBe(true)
    expect(md).toContain("Rain on the windows.")
    expect(md).toContain("- Check the yard")
    expect(md).toContain("Mira: I check the yard.")
    expect(md).toContain("You promised Gran Hesk")
    expect(md).not.toContain("__choices__")
    expect(md).not.toContain("moderation_report")
    expect(md).not.toContain("user-secret-id")
    expect(md).not.toContain("STORY_INIT_LOCK")
    expect(md).not.toContain("d20=19")
    expect(md).not.toMatch(/mature|nsfw|21\+|partyGate|lastTurn|stripe/i)
  })

  it("caps length and slugs the filename", () => {
    const events = Array.from({ length: 500 }, (_, i) => ({
      event_type: "player_action",
      message: `Turn ${i}`,
      created_at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
    }))
    const md = buildStoryBook({ title: "X", events, memory: null })
    const turns = md.split("\n").filter((line) => line.startsWith("Turn ")).length
    expect(turns).toBe(400)
    expect(md).toContain("Turn 499")
    expect(md).not.toContain("Turn 99\n")
    expect(storyBookFilename("The Sunken Court!")).toBe("eldoria-the-sunken-court.md")
    expect(storyBookFilename("***")).toBe("eldoria-story.md")
  })
})
