import { describe, expect, it } from "vitest"
import { questPromptContext } from "@/lib/game/quests/prompt-context"
import type { QuestProgress } from "@/lib/game/quests/types"

describe("questPromptContext", () => {
  it("stays within 300 characters", () => {
    const progress: QuestProgress[] = [
      {
        questId: "q_names_that_fade",
        status: "active",
        currentStepIds: ["archive_search"],
        doneStepIds: ["sign_list", "trust_register", "cross_ysra"],
        branchChoices: { trust_register: "ysra" },
        updatedTurn: 5,
      },
    ]
    const memory = {
      questProgress: progress,
      rumours: [
        { id: "r_erased_names", heardTurn: 1, source: "market" },
        { id: "r_guest_book", heardTurn: 2, source: "miri" },
        { id: "r_forged_seal", heardTurn: 3, source: "orren" },
        { id: "r_manor_buyer", heardTurn: 4, source: "archive" },
      ],
    }
    const text = questPromptContext(memory, 300)
    expect(text.length).toBeLessThanOrEqual(300)
    expect(text).toMatch(/The Names That Fade/)
  })
})