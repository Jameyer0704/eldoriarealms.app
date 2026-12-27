import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { makeHotspotPlayerAction } from "@/lib/game/explore/action-client"
import { validateExplorePlayerAction } from "@/lib/game/explore/action-validate"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { hotspotTargetKind } from "@/lib/game/explore/hotspot-target"
import {
  commitResolvedExploreArrival,
  pendingArrivalFromExploreRequest,
} from "@/lib/game/explore/travel-resolve"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { applyHarborCampaignStart, createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import { tideStart } from "@/lib/game/tideglass"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"

function freshHarborSave(): StoryMemory {
  const memory = hydrateCanonFields(
    applyHarborCampaignStart(
      createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }),
    ),
  )
  return {
    ...memory,
    starterScenarioId: "sunken-court",
    tideglass: tideStart(),
  }
}

/** The explore door button sends travel against the door hotspot, not go_through. */
function doorTravelRequest(hotspotId: string): ExploreActionRequest {
  const scene = getExploreSceneByLocationId("loc-harbor-docks")
  if (!scene) throw new Error("missing Harbor Docks scene")
  const hotspot = scene.hotspots.find((row) => row.id === hotspotId)
  if (!hotspot) throw new Error(`missing hotspot ${hotspotId}`)
  return {
    action: makeHotspotPlayerAction({
      sessionId: "session",
      source: "radial",
      verb: "travel",
      hotspotId,
      kind: hotspotTargetKind(hotspot),
      clientTurn: 1,
    }),
    locationId: scene.locationId,
  }
}

function openRoadMemory() {
  const memory = freshHarborSave() as unknown as Record<string, unknown>
  memory.questFlags = { chapter_2_complete: true, opening_done: true }
  memory.world = {
    ...((memory.world as Record<string, unknown>) ?? {}),
    currentLocationId: "loc_harbor_docks",
  }
  memory.scene = { where: "Harbor Docks" }
  memory.location = "Harbor Docks"
  return memory
}

describe("door UI travel request commits arrival", () => {
  it("sends travel against a door hotspot, and that request resolves to the door destination", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")
    expect(scene).toBeDefined()
    const request = doorTravelRequest("hs-exit-lantern-bridge")
    expect(request.action).toMatchObject({
      verb: "travel",
      source: "radial",
      target: { kind: "door", id: "hs-exit-lantern-bridge" },
    })
    const checked = validateExplorePlayerAction(request, scene!, {
      memory: openRoadMemory(),
    })
    expect(checked.ok).toBe(true)

    const arrival = pendingArrivalFromExploreRequest(request, scene!)
    expect(arrival).toMatchObject({
      verb: "go_through",
      hotspotId: "hs-exit-lantern-bridge",
    })
    const next = commitResolvedExploreArrival(openRoadMemory(), arrival!)
    expect(next.world).toMatchObject({ currentLocationId: "loc_lantern_bridge" })
    expect(String(next.location)).toMatch(/Lantern Bridge/)
  })

  it("does not move through the locked Lantern Bridge door", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")!
    const request = doorTravelRequest("hs-exit-lantern-bridge")
    const arrival = pendingArrivalFromExploreRequest(request, scene)
    const locked = freshHarborSave() as unknown as Record<string, unknown>
    locked.world = { currentLocationId: "loc_harbor_docks" }
    locked.location = "Harbor Docks"
    const next = commitResolvedExploreArrival(locked, arrival!)
    expect(next.world).toMatchObject({ currentLocationId: "loc_harbor_docks" })
  })

  it("arms the door arrival in the player-action path before narration", () => {
    const engine = readFileSync(path.join(process.cwd(), "app/actions/game-engine-actions.ts"), "utf8")
    const send = engine.slice(
      engine.indexOf("async function processPlayerAction"),
      engine.indexOf("export async function prepareGameStoryOpening"),
    )
    expect(send).toMatch(/pendingArrivalFromExploreRequest/)
    const commitAt = send.indexOf("commitExploreArrivalForTurn")
    const narrateAt = send.indexOf("callDungeonMasterAI")
    expect(commitAt).toBeGreaterThan(-1)
    expect(narrateAt).toBeGreaterThan(commitAt)
  })
})

describe("Harbor board opening path", () => {
  it("calls the opening persist from the unfinished Harbor board, including when narration is skipped", () => {
    const board = readFileSync(path.join(process.cwd(), "components/game-board.tsx"), "utf8")
    const initStart = board.indexOf("const initGame")
    const init = board.slice(initStart, board.indexOf("}, [devThreadFixture, initialSession.id, initialSession.status", initStart))
    expect(init).toMatch(/if \(harbor\)/)
    expect(init).toMatch(/prepareGameStoryOpening/)
    const prepare = readFileSync(path.join(process.cwd(), "app/actions/game-engine-actions.ts"), "utf8")
    const fn = prepare.slice(
      prepare.indexOf("export async function prepareGameStoryOpening"),
      prepare.indexOf("export async function streamGameStoryOpening"),
    )
    const early = fn.slice(fn.indexOf("tideglass && !isTideComplete"))
    expect(early.indexOf("persistOpeningCompletion")).toBeGreaterThan(-1)
    expect(early.indexOf("persistOpeningCompletion")).toBeLessThan(early.indexOf("hasOpening: false"))
  })

  it("refreshes location and story memory when a turn fails after travel", () => {
    const board = readFileSync(path.join(process.cwd(), "components/game-board.tsx"), "utf8")
    const stream = board.slice(board.indexOf("const streamTurn"), board.indexOf("const dismissPendingRollPanel"))
    const failure = stream.slice(stream.indexOf("} catch (err)"))
    expect(failure).toMatch(/await loadGameData\(\)/)
    expect(failure).toMatch(/getSessionStoryMemory|refreshStoryMemory/)
  })
})

describe("fresh Harbor save reaches chapter_2_complete after the opening path", () => {
  it("does not complete the ferry-list step before the opening path writes opening_done", () => {
    const memory = freshHarborSave()
    expect(readQuestFlags(memory)).not.toContain("opening_done")
    const settled = settleAuthoredTurnOnSave(memory, {
      locationId: "loc_harbor_docks",
      turn: 1,
      presentNpcIds: ["ysra_venn", "orren_vale"],
      storyItemIds: [],
      lastChoiceText: "Step aboard with the book",
    }).memory
    expect(readQuestProgress(settled).find((row) => row.questId === "q_harbor_names_that_fade")?.doneStepIds ?? []).not.toContain(
      "sign_list",
    )
  })
})
