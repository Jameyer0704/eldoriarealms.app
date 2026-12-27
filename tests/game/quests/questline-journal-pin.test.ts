import { describe, expect, it } from "vitest"
import { QUESTLINE_MAIN_QUESTS } from "@/lib/game/content/quests"
import { journalPinView, pinQuest, readPinnedQuestId, unpinQuest } from "@/lib/game/quests/journal-pin"

describe("questline journal pin", () => {
  it("pins and unpins a main questline entry", () => {
    const quest = QUESTLINE_MAIN_QUESTS[0]!
    const pinned = pinQuest(
      {
        questProgress: [
          {
            questId: quest.id,
            status: "active",
            currentStepIds: [quest.startStepId],
            doneStepIds: [],
            branchChoices: {},
            updatedTurn: 1,
          },
        ],
      },
      quest.id,
    )
    expect(readPinnedQuestId(pinned)).toBe(quest.id)
    const view = journalPinView(pinned)
    expect(view.empty).toBe(false)
    expect(view.title).toBe(quest.title)
    expect(readPinnedQuestId(unpinQuest(pinned))).toBeUndefined()
    expect(journalPinView(unpinQuest(pinned)).empty).toBe(true)
  })
})
