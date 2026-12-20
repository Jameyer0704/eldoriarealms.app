import { describe, expect, it } from "vitest"
import { validateExplorePlayerAction } from "@/lib/game/explore/action-validate"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { applyTravelToMemory, readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"

const docksScene = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))
const docks = "loc_harbor_docks"
const garden = "loc_moon_garden"

describe("gated explore travel context", () => {
  it("keeps dusk schedule and unlock flags when the client omits conditionContext", () => {
    const memory = {
      clock: { day: 1, time: "dusk" },
      questFlags: ["archive_key"],
      npcs: [{ id: "orren_vale", stage: "acquaintance" }],
      companions: [],
    }
    const req: ExploreActionRequest = {
      action: {
        id: "talk-orren",
        sessionId: "s",
        source: "radial",
        verb: "talk",
        target: { kind: "npc", id: "hs-npc-orren-vale" },
        clientTurn: 1,
      },
      locationId: docksScene.locationId,
    }
    expect(validateExplorePlayerAction(req, docksScene).ok).toBe(false)
    expect(validateExplorePlayerAction(req, docksScene, { memory }).ok).toBe(true)
  })

  it("validates a gated vault door using saved unlock flags after stream parsing omits context", () => {
    const vaultHotspot = docksScene.hotspots.find((h) => h.label === "Harbor Vaults")!
    const req: ExploreActionRequest = {
      action: {
        id: "door-vaults",
        sessionId: "s",
        source: "radial",
        verb: "go_through",
        target: { kind: "door", id: vaultHotspot.id },
        clientTurn: 2,
      },
      locationId: docksScene.locationId,
    }
    expect(validateExplorePlayerAction(req, docksScene).ok).toBe(false)
    expect(
      validateExplorePlayerAction(req, docksScene, { memory: { questFlags: ["archive_key"] } }).ok,
    ).toBe(true)
  })

  it("defers world location and scene fields until walk travel completes", () => {
    const memory = {
      location: "Harbor Docks",
      scene: {
        where: "Harbor Docks",
        present: ["Ysra Venn"],
        timeOfDay: "dusk",
        tension: 2,
        beat: "quiet",
      },
      world: { currentLocationId: docks },
    }
    const state = readExploreTravelWorldState(memory, docks)
    const result = resolveTravel({ from: docks, to: garden, mode: "walk" }, state, memory)
    if (!result.ok) throw new Error("expected open walk")
    expect(result.storyTurns).toBe(1)
    const next = applyTravelToMemory(memory, result)
    expect(next.world).toMatchObject({ currentLocationId: docks })
    expect(next.location).toBe("Harbor Docks")
    expect(next.scene).toEqual(memory.scene)
    expect(next.explore).toMatchObject({ pendingTravel: { to: garden, mode: "walk" } })
  })
})