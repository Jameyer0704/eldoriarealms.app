import { describe, expect, it, vi } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { findWorld2dHotspot, verbForWorld2dHotspot } from "@/lib/world2d/dm-handoff"
import { mergeHostMapObjects } from "@/lib/world2d/host-objects"
import { toCanonical, toLegacy } from "@/lib/world2d/hotspot-ids"
import {
  buildDoorHandoff,
  buildTalkHandoff,
  createWorld2dDmHandlers,
  hotspotIdForDoor,
} from "@/lib/world2d/interact/handoff"
import { parseInteractables } from "@/lib/world2d/interact/objects"
import {
  INTERACT_MISS,
  isTypingTarget,
  resolveWorld2dHotspot,
  resolveWorld2dNpcTalk,
} from "@/lib/world2d/interact/resolve"
import { parseNpcSpawns } from "@/lib/world2d/npc/parse"
import { npcSheetKeyFor } from "@/lib/world2d/npc/sprites"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import { buildNpcTalkContext } from "@/lib/world2d/npc/context"
import { loadSliceRegion, buildSceneMapFromPack } from "@/lib/world2d/region-loader"

describe("FIX-FIRST review: alias map and host Talk lookup", () => {
  const pack = serializeExploreScenesPack()
  const harborScene = pack.loc_harbor_docks ?? Object.values(pack).find((s) => s.locationId === "loc-harbor-docks")!
  const sceneMap = buildSceneMapFromPack(pack)

  it("exposes toCanonical and toLegacy for the travel-stream swap-in", () => {
    expect(toCanonical("hs-npc-ysra-venn")).toBe("hs-ysra")
    expect(toCanonical("hs-ysra")).toBe("hs-ysra")
    expect(toLegacy("hs-ysra")).toBe("hs-npc-ysra-venn")
    expect(toLegacy("ysra-venn")).toBe("hs-npc-ysra-venn")
    expect(toCanonical("hs-npc-miri-lark")).toBe("hs-npc-miri-lark")
    expect(toLegacy("miri-lark")).toBe("hs-npc-miri-lark")
  })

  it("resolves live Talk from canonical hs-ysra onto the shipped scene id", () => {
    const resolved = resolveWorld2dHotspot("hs-ysra", harborScene, sceneMap)
    expect(resolved).not.toBeNull()
    expect(resolved!.hotspotId).toBe("hs-npc-ysra-venn")
    expect(resolved!.verb).toBe("talk")
    expect(verbForWorld2dHotspot(harborScene, "hs-ysra")).toBe("talk")
    expect(findWorld2dHotspot(harborScene, "hs-ysra")?.id).toBe("hs-npc-ysra-venn")
    expect(findWorld2dHotspot(harborScene, "hs-npc-ysra-venn")?.defaultAction).toBe("talk")
  })
})

describe("FIX-FIRST review: map object spawns and scene-norm fallback", () => {
  it("spawns NPCs from maps-v1 objects and falls back to scene norm only when missing", () => {
    const map = { tilewidth: 64, width: 96, height: 54 }
    const mapObjects = [
      {
        type: "npc",
        name: "ysra-venn",
        x: 3072,
        y: 2176,
        width: 64,
        height: 64,
        properties: [{ name: "npcId", value: "ysra-venn" }],
      },
    ]
    const merged = mergeHostMapObjects({
      map,
      objects: mapObjects,
      fallbackSpawns: [
        { npcId: "ysra-venn", hotspotId: "hs-npc-ysra-venn", at: { x: 0.14, y: 0.69 } },
        { npcId: "orren-vale", hotspotId: "hs-npc-orren-vale", at: { x: 0.11, y: 0.81 } },
      ],
      chunkX: 1,
      chunkY: 1,
      hotspots: [
        {
          hotspotId: "hs-tide-register",
          locationId: "loc-harbor-docks",
          tileX: 38,
          tileY: 29,
          standTileX: 38,
          standTileY: 29,
        },
      ],
    })
    const spawns = parseNpcSpawns(map, merged)
    expect(spawns.map((row) => row.npcId).sort()).toEqual(["orren-vale", "ysra-venn"])
    const ysra = spawns.find((row) => row.npcId === "ysra-venn")
    expect(ysra?.x).toBe((3072 + 32) * 0.5)
    expect(ysra?.y).toBe((2176 + 64) * 0.5)
    const markers = parseInteractables(map, merged).filter((item) => item.kind === "hotspot")
    expect(markers.some((item) => item.hotspotId === "hs-tide-register")).toBe(true)
  })

  it("uses scene-norm fallback NPCs when the map has no spawn objects", () => {
    const map = { tilewidth: 64, width: 96, height: 54 }
    const merged = mergeHostMapObjects({
      map,
      objects: [],
      fallbackSpawns: [{ npcId: "ysra-venn", hotspotId: "hs-npc-ysra-venn", at: { x: 0.1406, y: 0.6944 } }],
      chunkX: 1,
      chunkY: 1,
      hotspots: [],
    })
    const scene = {
      add: {
        sprite: (x: number, y: number) => ({
          x,
          y,
          anims: { play() { return this } },
          scene: { anims: { exists: () => true } },
          setScale() { return this },
          setOrigin() { return this },
          setDepth() { return this },
          setPosition() { return this },
        }),
      },
      textures: { exists: () => false },
      anims: { exists: () => true, create: () => undefined },
    }
    const handle = spawnNpcs(scene as never, map, merged)
    expect(handle.actors).toHaveLength(1)
    expect(handle.actors[0]?.npcId).toBe("ysra-venn")
  })
})

describe("FIX-FIRST review: harbor hub talk and door miss", () => {
  const pack = serializeExploreScenesPack()
  const harborScene = pack.loc_harbor_docks ?? Object.values(pack).find((s) => s.locationId === "loc-harbor-docks")!
  const sceneMap = buildSceneMapFromPack(pack)
  const ctx = {
    sessionId: "sess-test",
    clientTurn: 0,
    scene: harborScene,
    exploreState: parseExploreState({}),
    conditionContext: { time: "afternoon" as const, allowMature: false, questFlags: {} },
  }

  it("talks to Miri, Cael, Mara, Pell, Nyx and Dame from the harbor hub via the scene pack", () => {
    const npcs = [
      ["miri-lark", "loc-lantern-lark"],
      ["cael-maren", "loc-maren-manor"],
      ["mara", "loc-moon-garden"],
      ["pell-ashby", "loc-salt-market"],
      ["nyx-arden", "loc-moonpetal-grove"],
      ["dame-ilsa-brennick", "loc-salt-archive"],
    ] as const
    for (const [npcId, locationId] of npcs) {
      const resolved = resolveWorld2dNpcTalk(npcId, harborScene, sceneMap, undefined, locationId)
      expect(resolved, npcId).not.toBeNull()
      expect(resolved!.verb).toBe("talk")
      expect(resolved!.scene.locationId).toBe(locationId)
      const turn = buildTalkHandoff(
        ctx,
        buildNpcTalkContext({
          npcId,
          mapId: "harbor_estuary",
          locationId,
        }),
        sceneMap,
      )
      expect(turn, npcId).not.toBeNull()
      expect(turn!.request.action.verb).toBe("talk")
      expect(turn!.request.locationId).toBe(locationId)
      expect(turn!.request.action.target?.id).toBe(resolved!.hotspotId)
    }
  })

  it("treats a door or travel miss as a no-op instead of the first door", async () => {
    expect(hotspotIdForDoor(harborScene, "No Such Door", "missing-map")).toBeNull()
    expect(buildDoorHandoff(ctx, { label: "No Such Door", target_map: "missing-map" })).toBeNull()
    const firstDoor = harborScene.hotspots.find((h) => h.type === "door")
    expect(firstDoor?.id).toBe("hs-exit-lantern-lark")

    const submit = vi.fn(async () => undefined)
    const misses: string[] = []
    const handlers = createWorld2dDmHandlers({
      dmCtx: ctx,
      submit,
      mapId: "harbor_estuary",
      scenes: sceneMap,
      onMiss: (message) => misses.push(message),
    })
    await handlers.onDoor({ label: "No Such Door", target_map: "missing-map" })
    await handlers.onTravel({ label: "No Such Path", target_map: "missing-map" })
    expect(submit).not.toHaveBeenCalled()
    expect(misses).toEqual([INTERACT_MISS.door, INTERACT_MISS.travel])
  })
})

describe("FIX-FIRST review: v1.2 sheets, quest_giver dedupe, typing guard", () => {
  it("prefers dedicated v1.2 sheets over PR 192 mira/doran/selene stand-ins", () => {
    expect(npcSheetKeyFor("ysra-venn", "mira")).toBe("npc-ysra-venn")
    expect(npcSheetKeyFor("orren-vale", "doran")).toBe("npc-orren-vale")
    expect(npcSheetKeyFor("nerissa-tide", "selene")).toBe("npc-nerissa-tide")
    expect(npcSheetKeyFor("corwin-tamsell", "npc-marker")).toBe("npc-corwin-tamsell")
  })

  it("dedupes duplicate quest_giver objects by canon id", () => {
    const map = { tilewidth: 64, width: 96, height: 54 }
    const objects = [
      {
        type: "npc",
        x: 3072,
        y: 2176,
        width: 64,
        height: 64,
        properties: [
          { name: "npc_id", value: "ysra-venn" },
          { name: "sprite", value: "mira" },
        ],
      },
      {
        type: "quest_giver",
        x: 3072,
        y: 2176,
        width: 64,
        height: 64,
        properties: [
          { name: "npc_id", value: "ysra-venn" },
          { name: "quest_id", value: "q-harbor-ysra-crossing" },
        ],
      },
    ]
    const spawns = parseNpcSpawns(map, objects)
    expect(spawns).toHaveLength(1)
    expect(spawns[0]?.questGiver).toBe(true)
    expect(spawns[0]?.questId).toBe("q-harbor-ysra-crossing")
    const items = parseInteractables(map, objects)
    expect(items.filter((item) => item.npcId === "ysra-venn")).toHaveLength(1)
    expect(items[0]?.kind).toBe("quest_giver")
  })

  it("does not treat typing in an input or textarea as an interact key", () => {
    expect(isTypingTarget({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true)
    expect(isTypingTarget({ tagName: "TEXTAREA" } as unknown as EventTarget)).toBe(true)
    expect(isTypingTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget)).toBe(true)
    expect(isTypingTarget({ tagName: "DIV" } as unknown as EventTarget)).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})

describe("region loader still builds harbor hotspots", () => {
  it("loads the harbor slice", () => {
    const pack = serializeExploreScenesPack()
    const region = loadSliceRegion("harbor_estuary", buildSceneMapFromPack(pack))
    expect(region.hotspots.length).toBeGreaterThan(0)
  })
})
