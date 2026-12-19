import { describe, expect, it } from "vitest"
import { questDefById } from "@/lib/game/quests/authored"
import {
  buildPrerequisiteContext,
  evaluatePrerequisites,
  questLibraryPrerequisitesMet,
} from "@/lib/game/quests/prerequisites"

describe("quest prerequisites", () => {
  const rv = questDefById("q_rv_bridge_ledger")!

  it("blocks Rivervale main before chapter and pact", () => {
    const ctx = buildPrerequisiteContext({
      rollingSummary: { chapterIndex: 2 },
      questProgress: [],
      questFlags: [],
    })
    expect(questLibraryPrerequisitesMet(rv, ctx)).toBe(false)
  })

  it("passes when chapter, flag, and harbor main complete", () => {
    const ctx = buildPrerequisiteContext({
      rollingSummary: { chapterIndex: 3 },
      world: { worldFlags: ["manor_pact"], unlockedRegionIds: ["harbor_estuary", "rivervale"] },
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "complete",
          currentStepIds: [],
          doneStepIds: ["court_truth"],
          branchChoices: {},
          updatedTurn: 10,
        },
      ],
    })
    expect(questLibraryPrerequisitesMet(rv, ctx)).toBe(true)
    expect(
      evaluatePrerequisites(
        [
          { type: "chapter_min", chapter: 3 },
          { type: "flag", flag: "manor_pact" },
        ],
        ctx,
      ),
    ).toBe(true)
  })
})