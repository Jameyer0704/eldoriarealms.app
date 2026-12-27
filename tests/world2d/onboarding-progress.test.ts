import { describe, expect, it } from "vitest"
import {
  LEARN_MEMORY_KEY,
  defaultLearnProgress,
  parseLearnProgress,
  readLearnProgressFromMemory,
  serializeLearnProgress,
  writeLearnProgressToMemory,
} from "@/lib/world2d/tutorial"

describe("learn progress save interface", () => {
  it("round-trips through the Codex-facing memory key", () => {
    const started = {
      ...defaultLearnProgress(),
      tutorialStatus: "active" as const,
      guidance: "story" as const,
      seenTooltips: ["d20" as const],
    }
    const memory = writeLearnProgressToMemory({ version: 1, explore: { mode: "explore" } }, started)
    expect(memory[LEARN_MEMORY_KEY]).toBeTruthy()
    expect(memory.explore).toEqual({ mode: "explore" })
    const read = readLearnProgressFromMemory(memory)
    expect(read.tutorialStatus).toBe("active")
    expect(read.guidance).toBe("story")
    expect(read.seenTooltips).toEqual(["d20"])
  })

  it("rejects unknown tooltip ids and guidance values", () => {
    const parsed = parseLearnProgress({
      tutorialStatus: "nope",
      guidance: "hard",
      seenTooltips: ["d20", "loot"],
    })
    expect(parsed.tutorialStatus).toBe("offered")
    expect(parsed.guidance).toBe("balanced")
    expect(parsed.seenTooltips).toEqual(["d20"])
    expect(serializeLearnProgress(parsed).version).toBe(1)
  })
})
