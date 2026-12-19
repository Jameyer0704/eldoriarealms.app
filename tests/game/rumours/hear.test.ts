import { describe, expect, it } from "vitest"
import { hearRumour } from "@/lib/game/rumours/hear"
import { readQuestFlags, readRumours } from "@/lib/game/quests/progress"

describe("hearRumour", () => {
  it("is idempotent and sets flags", () => {
    const memory: Record<string, unknown> = {}
    const first = hearRumour(memory, "r_erased_names", 3)
    expect(first.heard).toBe(true)
    expect(readRumours(first.memory)).toHaveLength(1)
    expect(readQuestFlags(first.memory)).toContain("rumour_erased_names")
    const second = hearRumour(first.memory, "r_erased_names", 4)
    expect(second.heard).toBe(false)
    expect(readRumours(second.memory)).toHaveLength(1)
  })
})