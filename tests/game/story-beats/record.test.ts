import { describe, expect, it } from "vitest"
import { recordStoryBeat } from "@/lib/game/story-beats/record"
import { readStoryBeats } from "@/lib/game/quests/progress"

describe("recordStoryBeat", () => {
  it("is idempotent", () => {
    const memory: Record<string, unknown> = {}
    const first = recordStoryBeat(memory, "beat_opening_signed", 1)
    expect(first.recorded).toBe(true)
    expect(readStoryBeats(first.memory)[0]?.title).toBe("The fading list")
    const second = recordStoryBeat(first.memory, "beat_opening_signed", 2)
    expect(second.recorded).toBe(false)
    expect(readStoryBeats(second.memory)).toHaveLength(1)
  })
})