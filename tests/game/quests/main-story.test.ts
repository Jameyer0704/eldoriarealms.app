import { describe, expect, it } from "vitest"
import {
  applyBossDefeatHook,
  canAdvanceToChapter,
  chapterForIndex,
  readChapterIndex,
} from "@/lib/game/quests/main-story"

describe("main story progression", () => {
  it("reads chapterIndex from rollingSummary", () => {
    expect(readChapterIndex({})).toBe(1)
    expect(readChapterIndex({ rollingSummary: { chapterIndex: 3 } })).toBe(3)
  })

  it("maps chapters to acts and boss hooks", () => {
    const ch2 = chapterForIndex(2)
    expect(ch2?.bossDefeatFlag).toBe("boss_vane_done")
    expect(ch2?.branchFlag).toBe("manor_pact")
  })

  it("applyBossDefeatHook adds flag and suggests chapter bump", () => {
    const r = applyBossDefeatHook([], "boss_vane_done", 1)
    expect(r.flags).toContain("boss_vane_done")
    expect(r.suggestedChapterIndex).toBe(2)
  })

  it("canAdvanceToChapter respects milestone quests", () => {
    const memory = {
      rollingSummary: { chapterIndex: 1 },
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "complete",
          currentStepIds: [],
          doneStepIds: ["court_truth"],
          branchChoices: {},
          updatedTurn: 1,
        },
      ],
      world: { worldFlags: ["register_owner", "manor_pact", "boss_vane_done"] },
    }
    const completed = new Set(["q_names_that_fade"])
    expect(canAdvanceToChapter(memory, 2, completed)).toBe(true)
    expect(canAdvanceToChapter(memory, 4, completed)).toBe(false)
  })
})