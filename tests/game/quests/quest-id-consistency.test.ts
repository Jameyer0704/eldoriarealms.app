/**
 * WAEG-18 fix 1: quest id consistency. Canonical id q_names_that_fade; aliases
 * q_harbor_names_that_fade (content pack repo_id) and q-harbor-names-that-fade (content id).
 */
import { describe, expect, it } from "vitest"
import { mirrorQuestsToStoryMemory, mergeMirroredQuests } from "@/lib/game/quests/mirror"
import { questDefById } from "@/lib/game/quests/authored"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { canonicalQuestId } from "@/lib/game/quests/quest-ids"
import { buildQuestJournalView } from "@/lib/game/adventure-journal"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import type { QuestProgress } from "@/lib/game/quests/types"

const row = (questId: string, status: QuestProgress["status"]): QuestProgress => ({
  questId, status, currentStepIds: ["sign_list"], doneStepIds: [], branchChoices: {}, updatedTurn: 0,
})
const IDS = ["q_names_that_fade", "q_harbor_names_that_fade", "q-harbor-names-that-fade"]

describe("quest id consistency", () => {
  it("resolves every spelling to the canonical id", () => {
    for (const id of IDS) {
      expect(canonicalQuestId(id)).toBe("q_names_that_fade")
      expect(questDefById(id)?.id).toBe("q_names_that_fade")
    }
  })

  it.each(IDS)("an active quest stored as %s shows in the mirrored journal once, under the canonical id", (id) => {
    for (const lookup of [undefined, loadQuestPack().defById]) {
      const out = lookup
        ? mirrorQuestsToStoryMemory([row(id, "active")], lookup)
        : mirrorQuestsToStoryMemory([row(id, "active")])
      expect(out.map((q) => q.id + ":" + q.status)).toEqual(["q_names_that_fade:active"])
    }
  })

  it("does not duplicate when both spellings appear in progress", () => {
    const out = mirrorQuestsToStoryMemory(
      [row("q_harbor_names_that_fade", "available"), row("q_names_that_fade", "active")],
      loadQuestPack().defById,
    )
    expect(out).toHaveLength(1)
    expect(out[0].id).toBe("q_names_that_fade")
    expect(out[0].status).toBe("active")
  })

  it("merge replaces an existing journal row stored under the alias or content id", () => {
    const mirrored = mirrorQuestsToStoryMemory([row("q_harbor_names_that_fade", "active")])
    for (const id of ["q_harbor_names_that_fade", "q-harbor-names-that-fade"]) {
      const merged = mergeMirroredQuests(
        [{ id, title: "The Names That Fade", kind: "main", objectives: [], reward: "", status: "active" }],
        mirrored,
      )
      expect(merged.map((q) => q.id)).toEqual(["q_names_that_fade"])
    }
  })

  it.each(["q_harbor_names_that_fade", "q_names_that_fade"])("journal shows an active quest stored as %s exactly once", (id) => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    const m = {
      ...memory,
      quests: [{ id, title: "The Names That Fade", kind: "main", objectives: [], reward: "", status: "active" }],
      questProgress: [row(id === "q_names_that_fade" ? "q_harbor_names_that_fade" : "q_names_that_fade", "active")],
    } as unknown as typeof memory
    const view = buildQuestJournalView(m)
    const cards = [...view.main, ...view.world].filter((c) => canonicalQuestId(c.questId) === "q_names_that_fade")
    expect(cards).toHaveLength(1)
  })

  it("journal does not duplicate a narrated alias row next to the canonical progress row", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    const m = {
      ...memory,
      quests: [{ id: "q_harbor_names_that_fade", title: "The Names That Fade", kind: "main", objectives: [], reward: "", status: "active" }],
      questProgress: [row("q_names_that_fade", "active")],
    } as unknown as typeof memory
    const view = buildQuestJournalView(m)
    const cards = [...view.main, ...view.world].filter((c) => canonicalQuestId(c.questId) === "q_names_that_fade")
    expect(cards).toHaveLength(1)
  })
})
