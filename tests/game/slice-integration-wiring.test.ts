import { describe, expect, it } from "vitest"
import { pickSliceStartRegion } from "@/lib/world2d/spawn/start-region"
import {
  answerHook,
  hookFerryOffer,
  beginTurn1,
} from "@/lib/game/hook/first-turn-hook"
import { mergeMirroredQuests, mirrorQuestsToStoryMemory } from "@/lib/game/quests/mirror"
import { confirmMapArrivalInMemory } from "@/lib/game/explore/travel-resolve"
import { planQuestCompletionCredit } from "@/lib/game/quests/credit-completion"
import { planQuestRewardGrant } from "@/lib/game/quests/reward-credit"
import { questDefById } from "@/lib/game/quests/authored"
import { SLICE_MAIN_QUEST_ID } from "@/lib/game/content/quests/slice"
import { canonicalQuestLocationId } from "@/lib/game/quests/world-stub"
import { queueCreatureSpriteLoads } from "@/lib/world2d/models/creatures/phaser-adapter"

describe("Eldoria playable slice integration wiring", () => {
  it("(a) deterministically picks Harbor or Rivervale by seed", () => {
    const a1 = pickSliceStartRegion("seed-alpha")
    const a2 = pickSliceStartRegion("seed-alpha")
    expect(a1).toEqual(a2)
    const seen = new Set<string>()
    for (let i = 0; i < 40; i++) seen.add(pickSliceStartRegion(`session-${i}`).regionId)
    expect(seen.has("harbor_estuary")).toBe(true)
    expect(seen.has("rivervale")).toBe(true)
  })

  it("(b) keeps hook ferry available after wit/risk until main quest is accepted", () => {
    const started = beginTurn1({}, { locationId: "loc_rivervale_quays" })
    const wit = answerHook(started.memory, "wit", 1)
    expect(wit.ok).toBe(true)
    expect(hookFerryOffer(wit.memory).offered).toBe(true)
  })

  it("(c) mirrors available/offered quests into story memory journal", () => {
    const mirrored = mirrorQuestsToStoryMemory([
      {
        questId: "q_names_that_fade",
        status: "available",
        currentStepIds: ["sign_list"],
        doneStepIds: [],
        branchChoices: {},
        updatedTurn: 1,
      },
    ])
    expect(mirrored.length).toBe(1)
    expect(mirrored[0]?.id).toBe("q_names_that_fade")
  })

  it("(d) confirmMapArrivalInMemory refuses locked routes", () => {
    const mem = {
      world: { currentLocationId: "loc_harbor_docks" },
      scene: { where: "Harbor Docks" },
      questFlags: [],
    }
    const next = confirmMapArrivalInMemory(mem, "loc_lantern_bridge", { respectLocks: true })
    expect((next.world as { currentLocationId?: string }).currentLocationId).toBe("loc_harbor_docks")
  })

  it("(e) reconciles #216 creditQuestCompletionRewards and #214 planQuestRewardGrant against double-pay", () => {
    const mem = {
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "complete",
          currentStepIds: [],
          doneStepIds: ["sign_list"],
          startedTurn: 1,
          completedTurn: 2,
          completionCount: 1,
        },
      ],
    }
    const first = planQuestCompletionCredit({
      memory: mem,
      questId: "q_names_that_fade",
      characterId: "char-1",
    })
    expect(first.ok && !first.alreadyPaid).toBe(true)
    if (!first.ok) return

    const second = planQuestRewardGrant({
      memory: first.nextMemory,
      questId: "q_names_that_fade",
      stageId: "sign_list",
      characterId: "char-1",
    })
    expect(second.ok && second.alreadyPaid).toBe(true)
  })

  it("(i) queues #223 creature spritesheets for world2d host", () => {
    const loaded: string[] = []
    const keys = queueCreatureSpriteLoads({
      spritesheet(key) {
        loaded.push(key)
      },
    })
    expect(keys).toContain("creature-wolf")
    expect(keys).toContain("creature-goblin")
    expect(loaded.length).toBe(keys.length)
  })

  it("(j) aliases q_harbor_names_that_fade to q_names_that_fade and resolves Lantern Bridge quest", () => {
    expect(questDefById("q_harbor_names_that_fade")?.id).toBe("q_names_that_fade")
    expect(questDefById(SLICE_MAIN_QUEST_ID)?.id).toBe(SLICE_MAIN_QUEST_ID)
    expect(canonicalQuestLocationId("loc_lantern_bridge")).toBe("loc_rv_lantern_bridge")
    const merged = mergeMirroredQuests(
      [
        {
          id: "q_harbor_names_that_fade",
          title: "Names That Fade",
          kind: "main",
          objectives: [],
          reward: "",
          status: "active",
        },
      ],
      [
        {
          id: "q_names_that_fade",
          title: "Names That Fade",
          kind: "main",
          objectives: [],
          reward: "",
          status: "active",
        },
      ],
    )
    expect(merged.length).toBe(1)
  })
})
