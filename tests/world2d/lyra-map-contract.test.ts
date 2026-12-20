import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { isWalkableTile } from "@/lib/world2d/collision-grid"
import { mapObjectPositions } from "@/lib/world2d/map-objects"
import { readMapContract, resolveRuntimeCollision, type TiledMapJson } from "@/lib/world2d/player/map-contract"
import {
  findDoorAtStand,
  parseMapObjects,
  planDoorTransition,
} from "@/lib/world2d/player/transitions"
import { buildSceneMapFromPack, loadSliceRegion } from "@/lib/world2d/region-loader"

function loadMap(regionId: "harbor_estuary" | "rivervale"): TiledMapJson {
  return JSON.parse(
    readFileSync(path.join(process.cwd(), "public/world/maps", `${regionId}.tmj`), "utf8"),
  ) as TiledMapJson
}

function objectLayer(map: TiledMapJson) {
  return map.layers.find((layer) => layer.name === "objects")?.objects ?? []
}

describe("Lyra map v1.2 contract", () => {
  const scenes = buildSceneMapFromPack(serializeExploreScenesPack())

  it("paints ground, decor, and above and hides collision", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const contract = readMapContract(loadMap(regionId))
      expect(contract.visualLayers.map((layer) => layer.name)).toEqual(["ground", "decor", "above"])
      expect(contract.hasContractCollision).toBe(true)
    }
  })

  it("uses the Tiled collision layer from the loaded region", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const map = loadMap(regionId)
      const region = loadSliceRegion(regionId, scenes)
      const collision = resolveRuntimeCollision(map, region.collision)
      expect(collision.walkable).toEqual(region.collision.walkable)
      if (regionId === "harbor_estuary") {
        expect(isWalkableTile(collision, 38, 30)).toBe(false)
      }
    }
  })

  it("reads spawnKey, npcId, warp, and locationId from shipped Harbor objects", () => {
    const map = loadMap("harbor_estuary")
    const parsed = parseMapObjects(objectLayer(map), {
      tilewidth: 64,
      scale: 0.5,
      collision: readMapContract(map).collision ?? undefined,
    })
    expect(parsed.spawns.find((spawn) => spawn.id === "default")).toMatchObject({
      id: "default",
      tileX: 45,
      tileY: 28,
    })
    expect(parsed.npcs.find((npc) => npc.npcId === "ysra-venn")).toMatchObject({
      npcId: "ysra-venn",
      tileX: 48,
      tileY: 33,
    })
    const warp = parsed.doors.find((door) => door.id === "warp-harbor-rivervale")
    expect(warp).toMatchObject({
      kind: "travel",
      targetMap: "rivervale",
      targetSpawn: "from:loc-harbor-docks",
    })
    expect(planDoorTransition(warp!)).toMatchObject({
      regionId: "rivervale",
      targetSpawn: "from:loc-harbor-docks",
    })
    expect(parsed.doors.find((door) => door.id === "hs-exit-lantern-lark")).toMatchObject({
      kind: "door",
      locationId: "loc-lantern-lark",
      tileX: 24,
      tileY: 23,
      standTileX: 24,
      standTileY: 24,
    })
  })

  it("places NPCs, doors, and warps on mapObjectPositions tiles", () => {
    for (const regionId of ["harbor_estuary", "rivervale"] as const) {
      const map = loadMap(regionId)
      const parsed = parseMapObjects(objectLayer(map), {
        tilewidth: 64,
        scale: 0.5,
        collision: readMapContract(map).collision ?? undefined,
      })
      const positions = mapObjectPositions(regionId)
      for (const npc of positions.npcs) {
        expect(parsed.npcs.find((entry) => entry.npcId === npc.npcId)).toMatchObject({
          tileX: npc.tileX,
          tileY: npc.tileY,
        })
      }
      for (const door of positions.doors) {
        expect(parsed.doors.find((entry) => entry.id === door.name)).toMatchObject({
          tileX: door.tileX,
          tileY: door.tileY,
          standTileX: door.standTileX,
          standTileY: door.standTileY,
        })
      }
      for (const warp of positions.warps) {
        expect(parsed.doors.find((entry) => entry.id === warp.name)).toMatchObject({
          kind: "travel",
          tileX: warp.tileX,
          tileY: warp.tileY,
        })
      }
    }
  })

  it("loads Harbor spawn (45,28) and Rivervale spawn (48,28)", () => {
    expect(loadSliceRegion("harbor_estuary", scenes).spawns.default).toEqual({ tileX: 45, tileY: 28 })
    expect(loadSliceRegion("rivervale", scenes).spawns.default).toEqual({ tileX: 48, tileY: 28 })
  })

  it("lets the player interact with a blocked door from the adjacent stand tile", () => {
    const map = loadMap("harbor_estuary")
    const parsed = parseMapObjects(objectLayer(map), {
      tilewidth: 64,
      scale: 0.5,
      collision: readMapContract(map).collision ?? undefined,
    })
    const door = parsed.doors.find((entry) => entry.id === "hs-exit-lantern-lark")
    expect(door).toBeTruthy()
    expect(findDoorAtStand(parsed.doors, 24, 23)).toBeNull()
    expect(findDoorAtStand(parsed.doors, door!.standTileX!, door!.standTileY!)?.id).toBe(
      "hs-exit-lantern-lark",
    )
  })
})
