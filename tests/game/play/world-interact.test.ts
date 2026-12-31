import { describe, expect, it } from "vitest"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import {
  interactTargetFromStageId,
  routeWorldInteract,
} from "@/lib/game/play/world-interact"
import { worldActorsFromScene, worldLevelFromScene } from "@/lib/game/play/world-stage-model"
import {
  liftHotspotsAbovePlayHud,
  PLAY_HUD_HOTSPOT_MAX_Y,
  stageHotspotsFromScene,
} from "@/lib/game/play/stage-model"

const scene = getExploreSceneByLocationId("loc-harbor-docks")
const talk = stageHotspotsFromScene({ scene, memory: { version: 1, npcs: [] }, allowMature: false }).talk
const level = worldLevelFromScene({
  scene,
  locationId: "loc_harbor_docks",
  locationLabel: "Harbor Docks",
  timeOfDay: "dusk",
  weather: "clear",
  talk,
})

describe("WorldCanvas interact routing", () => {
  it("routes an NPC hotspot to talk", () => {
    const nerissa = talk.find((row) => row.npcId.includes("nerissa")) ?? talk[0]
    expect(nerissa).toBeTruthy()
    const command = routeWorldInteract({
      target: {
        type: "hotspot",
        hotspot: {
          id: nerissa!.hotspotId,
          kind: "npc",
          refId: nerissa!.npcId,
          label: nerissa!.name,
          position: [0, 0, 0],
          radius: 1,
        },
      },
      scene,
      talk,
    })
    expect(command).toMatchObject({ kind: "talk", talk: { npcId: nerissa!.npcId } })
  })

  it("routes an actor NPC to talk", () => {
    const actors = worldActorsFromScene({ scene, playerName: "Mira", talk })
    const npc = actors.find((row) => row.kind === "npc")
    expect(npc).toBeTruthy()
    const command = routeWorldInteract({
      target: { type: "actor", actor: npc! },
      scene,
      talk,
    })
    expect(command.kind).toBe("talk")
  })

  it("routes a loot hotspot to pick up", () => {
    const loot = scene?.hotspots.find((row) => row.id === "hs-salt-glass-bead")
    expect(loot?.defaultAction).toBe("pick_up")
    const command = routeWorldInteract({
      target: {
        type: "hotspot",
        hotspot: {
          id: "hs-salt-glass-bead",
          kind: "item",
          refId: loot!.refId ?? loot!.id,
          label: loot!.label,
          position: [0, 0, 0],
          radius: 1,
        },
      },
      scene,
      talk,
    })
    expect(command).toMatchObject({ kind: "hotspot", verb: "pick_up", hotspot: { id: "hs-salt-glass-bead" } })
  })

  it("routes an examine hotspot to inspect", () => {
    const object = scene?.hotspots.find((row) => row.id === "hs-ferry-gangplank")
    expect(object).toBeTruthy()
    const command = routeWorldInteract({
      target: {
        type: "hotspot",
        hotspot: {
          id: object!.id,
          kind: "examine",
          refId: object!.refId ?? object!.id,
          label: object!.label,
          position: [0, 0, 0],
          radius: 1,
        },
      },
      scene,
      talk,
    })
    expect(command).toMatchObject({ kind: "hotspot", verb: "inspect", hotspot: { id: "hs-ferry-gangplank" } })
  })

  it("routes an exit to travel through the authored door", () => {
    const exit = level.exits.find((row) => row.toLocationId === "loc-lantern-lark")
    expect(exit).toBeTruthy()
    const command = routeWorldInteract({
      target: { type: "exit", exit: exit! },
      scene,
      talk,
    })
    expect(command).toMatchObject({
      kind: "hotspot",
      verb: "go_through",
      hotspot: { id: "hs-exit-lantern-lark" },
    })
  })

  it("lifts stage chips above the look A story overlay", () => {
    const lifted = liftHotspotsAbovePlayHud([
      { id: "hs-npc-nerissa-tide", label: "Nerissa Solis", kind: "npc", x: 0.62, y: 0.82 },
      { id: "hs-moon-garden", label: "Moon Garden", kind: "exit", x: 0.8, y: 0.4 },
    ])
    expect(lifted[0]?.y).toBe(PLAY_HUD_HOTSPOT_MAX_Y)
    expect(lifted[1]?.y).toBe(0.4)
  })

  it("maps a SceneStage fallback click onto the same interact target", () => {
    const target = interactTargetFromStageId({
      hotspotId: "hs-salt-glass-bead",
      scene,
      talk,
      levelHotspots: level.hotspots,
      exits: level.exits,
    })
    expect(target).toMatchObject({ type: "hotspot", hotspot: { id: "hs-salt-glass-bead", kind: "item" } })
  })
})
