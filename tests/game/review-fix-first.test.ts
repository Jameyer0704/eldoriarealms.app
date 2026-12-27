import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { sameLocationId, toCanonical, toLegacy } from "@/lib/game/location-id"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import {
  commitResolvedExploreArrival,
  preserveArrivalAfterNarrationFailure,
  readExploreTravelWorldState,
  resolveTravel,
} from "@/lib/game/explore/travel-resolve"
import { hasQuestFlag } from "@/lib/game/location-presence"
import { recordBossVictoryFlags } from "@/lib/game/explore/combat-memory"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { completeOpeningScene } from "@/lib/game/quests/opening-complete"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import { diceFromRollResult, settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { applyHarborCampaignStart, createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import type { LocationId } from "@/lib/game/locations"

const ROAD_IDS = [
  "silvergale-road",
  "frosthold-road",
  "emberforge-road",
  "silkwood-road",
  "ashbound-road",
] as const

function harborSave(): StoryMemory {
  return hydrateCanonFields(
    applyHarborCampaignStart(
      createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }),
    ),
  )
}

function settle(
  memory: StoryMemory,
  input: Parameters<typeof settleAuthoredTurnOnSave>[1],
): StoryMemory {
  return settleAuthoredTurnOnSave(memory, input).memory
}

describe("content road ids round-trip", () => {
  it.each(ROAD_IDS)("round-trips %s through toCanonical and toLegacy", (road) => {
    const legacy = road.replaceAll("-", "_")
    expect(toCanonical(road)).toBe(road)
    expect(toLegacy(road)).toBe(legacy)
    expect(toCanonical(legacy)).toBe(road)
    expect(toLegacy(legacy)).toBe(legacy)
    expect(sameLocationId(road, legacy)).toBe(true)
    expect(getExploreSceneByLocationId(road)?.locationId).toBe(road)
    expect(getExploreSceneByLocationId(legacy)?.locationId).toBe(road)
  })

  it("keeps existing loc-id and region-id return values", () => {
    expect(toCanonical("loc_harbor_docks")).toBe("loc-harbor-docks")
    expect(toLegacy("loc-harbor-docks")).toBe("loc_harbor_docks")
    expect(toCanonical("rivervale")).toBeUndefined()
    expect(toLegacy("harbor_estuary")).toBeUndefined()
    expect(toLegacy("Rivervale")).toBeUndefined()
  })
})

describe("Harbor opening writes opening_done", () => {
  it("leaves the first Names That Fade step unfinished on a fresh save", () => {
    const memory = harborSave()
    expect(readQuestFlags(memory)).not.toContain("opening_done")
    const settled = settle(memory, {
      locationId: "loc_harbor_docks",
      turn: 1,
      presentNpcIds: ["ysra_venn", "orren_vale"],
      storyItemIds: [],
    })
    const progress = readQuestProgress(settled).find((row) => row.questId === "q_harbor_names_that_fade")
    expect(progress?.doneStepIds ?? []).not.toContain("sign_list")
  })

  it("progresses a fresh Harbor save from the opening through chapter_2_complete", () => {
    let memory = completeOpeningScene(harborSave())
    expect(readQuestFlags(memory)).toContain("opening_done")

    memory = settle(memory, {
      locationId: "loc_harbor_docks",
      turn: 1,
      presentNpcIds: ["ysra_venn", "orren_vale"],
      storyItemIds: [],
    })
    expect(readQuestProgress(memory).find((row) => row.questId === "q_harbor_names_that_fade")?.doneStepIds).toContain(
      "sign_list",
    )

    memory = settle(memory, {
      locationId: "loc_harbor_docks",
      turn: 2,
      presentNpcIds: ["ysra_venn", "orren_vale"],
      storyItemIds: [],
      lastChoiceText: "Give the register to Ysra and cast off",
    })

    memory = {
      ...memory,
      explore: { takenLoot: ["hs-salt-glass-bead"] },
    } as StoryMemory
    memory = settle(memory, {
      locationId: "loc_harbor_docks",
      turn: 3,
      presentNpcIds: ["ysra_venn"],
      storyItemIds: [],
    })

    memory = settle(memory, {
      locationId: "loc_salt_archive",
      turn: 4,
      presentNpcIds: [],
      storyItemIds: [],
      lastChoiceText: "[DICE ROLL RESULT] Perception Check: d20, total 15 vs DC 13. SUCCESS",
    })

    memory = settle(memory, {
      locationId: "loc_maren_manor",
      turn: 5,
      presentNpcIds: ["cael_maren"],
      storyItemIds: [],
      interactedNpcId: "cael_maren",
      questTags: [{ questId: "q_harbor_names_that_fade", stepId: "trace_buyer" }],
    })

    const vaneFight = {
      status: "victory",
      fighters: [{ team: "enemy", hp: 0, bossId: "boss-harbor-bailiff-vane" }],
    } as unknown as ExploreCombatPhase
    const afterVane = memory as unknown as Record<string, unknown>
    recordBossVictoryFlags(afterVane, vaneFight)
    memory = afterVane as unknown as StoryMemory
    memory = settle(memory, {
      locationId: "loc_harbor_docks",
      turn: 6,
      presentNpcIds: [],
      storyItemIds: [],
    })

    memory = settle(memory, {
      locationId: "loc_maren_manor",
      turn: 7,
      presentNpcIds: ["cael_maren"],
      storyItemIds: [],
      lastChoiceText: "heart: Ally publicly with Cael against the Crown clerks",
    })

    const progress = readQuestProgress(memory).find((row) => row.questId === "q_harbor_names_that_fade")
    expect(progress?.status).toBe("complete")
    expect(readQuestFlags(memory)).toContain("chapter_2_complete")
    expect(hasQuestFlag(memory as unknown as Record<string, unknown>, "chapter_2_complete")).toBe(true)

    const state = readExploreTravelWorldState(memory as unknown as Record<string, unknown>, "loc_harbor_docks")
    const road = resolveTravel(
      { from: "loc-harbor-docks" as LocationId, to: "loc-lantern-bridge" as LocationId, mode: "walk" },
      state,
      memory as unknown as Record<string, unknown>,
    )
    expect(road).toMatchObject({ ok: true, to: "loc_lantern_bridge" })
  })

  it("writes opening_done from the opening persist path, not from model output", () => {
    const engine = readFileSync(path.join(process.cwd(), "app/actions/game-engine-actions.ts"), "utf8")
    const opening = engine.slice(
      engine.indexOf("async function ensureGameStoryInitialized"),
      engine.indexOf("// Hold the session lock"),
    )
    expect(opening).toMatch(/persistOpeningCompletion/)
    const helper = readFileSync(path.join(process.cwd(), "lib/game/quests/opening-complete.ts"), "utf8")
    expect(helper).toMatch(/opening_done/)
    expect(helper).toMatch(/completeOpeningScene/)
    expect(opening).not.toMatch(/opening_done[\s\S]{0,80}callDungeonMasterAI/)
  })

  it("reads a server roll result and keeps a won boss flag on the save", () => {
    expect(
      diceFromRollResult("[DICE ROLL RESULT] Perception Check: d20, total 15 vs DC 13. SUCCESS"),
    ).toEqual({ skill: "Perception", dc: 13, success: true })
    const save: Record<string, unknown> = { questFlags: ["opening_done"] }
    recordBossVictoryFlags(save, {
      status: "victory",
      fighters: [{ team: "enemy", hp: 0, bossId: "boss-harbor-bailiff-vane" }],
    } as unknown as ExploreCombatPhase)
    expect(save.questFlags).toEqual(["opening_done", "boss_vane_done"])
  })
})

describe("travel arrival commits before narration", () => {
  const docks = "loc_harbor_docks" as LocationId
  const bridge = "loc_lantern_bridge" as LocationId

  function openRoadMemory() {
    const memory = harborSave() as unknown as Record<string, unknown>
    memory.questFlags = { chapter_2_complete: true }
    memory.world = {
      ...((memory.world as Record<string, unknown>) ?? {}),
      currentLocationId: docks,
    }
    memory.scene = { where: "Harbor Docks" }
    memory.location = "Harbor Docks"
    return memory
  }

  it("commits map travel when the road is open", () => {
    const next = commitResolvedExploreArrival(openRoadMemory(), {
      verb: "travel",
      fromLocationId: "loc-harbor-docks",
      toLocationId: "loc-lantern-bridge",
      mode: "walk",
    })
    expect(next.world).toMatchObject({ currentLocationId: bridge })
    expect(String(next.location)).toMatch(/Lantern Bridge/)
  })

  it("commits Go through on the open Harbor door to Lantern Bridge", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")
    expect(scene).toBeDefined()
    const next = commitResolvedExploreArrival(openRoadMemory(), {
      verb: "go_through",
      fromLocationId: "loc-harbor-docks",
      hotspotId: "hs-exit-lantern-bridge",
      scene: scene!,
    })
    expect(next.world).toMatchObject({ currentLocationId: bridge })
  })

  it("keeps the committed arrival when narration fails, and retry stays at the destination", () => {
    const before = openRoadMemory()
    const committed = commitResolvedExploreArrival(before, {
      verb: "travel",
      fromLocationId: docks,
      toLocationId: bridge,
      mode: "walk",
    })
    const restored = preserveArrivalAfterNarrationFailure(before, committed)
    expect(restored.world).toMatchObject({ currentLocationId: bridge })
    expect(String(restored.location)).toMatch(/Lantern Bridge/)

    const retry = commitResolvedExploreArrival(restored, {
      verb: "travel",
      fromLocationId: bridge,
      toLocationId: bridge,
      mode: "walk",
    })
    expect(retry.world).toMatchObject({ currentLocationId: bridge })
  })

  it("commits the arrival before the narrator call and does not save error text", () => {
    const engine = readFileSync(path.join(process.cwd(), "app/actions/game-engine-actions.ts"), "utf8")
    const send = engine.slice(
      engine.indexOf("async function processPlayerAction"),
      engine.indexOf("export async function prepareGameStoryOpening"),
    )
    const commitAt = send.indexOf("commitExploreArrivalForTurn")
    const narrateAt = send.indexOf("callDungeonMasterAI")
    expect(commitAt).toBeGreaterThan(-1)
    expect(narrateAt).toBeGreaterThan(commitAt)
    expect(send).toMatch(/commitExploreArrivalForTurn/)
    const voidSrc = readFileSync(path.join(process.cwd(), "lib/game/dm-turn-void.ts"), "utf8")
    expect(voidSrc).toMatch(/preserveArrivalAfterNarrationFailure/)
    const failure = send.slice(send.indexOf("send_player_action_dm_unavailable"), send.indexOf("let rawNarration"))
    expect(failure).not.toMatch(/addGameEvent\([^)]*"narration"/)
    expect(failure).toMatch(/DM_UNAVAILABLE/)
    expect(engine).toMatch(/settleQuestAfterDiceTurn/)
    expect(engine).toMatch(/questTags: canonValidation\.accepted\.quests/)
  })
})
