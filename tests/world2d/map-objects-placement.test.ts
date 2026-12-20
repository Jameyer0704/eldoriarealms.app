import { describe, expect, it } from "vitest"
import { desiredActorMarkersFromMap } from "@/lib/world2d/player/actor-markers"
import { readMapContract } from "@/lib/world2d/player/map-contract"
import { parseMapObjects } from "@/lib/world2d/player/transitions"

const harborObjects = [
  {
    name: "default",
    type: "spawn",
    x: 2880,
    y: 1856,
    width: 64,
    height: 64,
    properties: [
      { name: "id", value: "default" },
      { name: "tile_x", value: 45 },
      { name: "tile_y", value: 28 },
    ],
  },
  {
    name: "warp-harbor-rivervale",
    type: "travel",
    x: 2688,
    y: 2048,
    width: 64,
    height: 64,
    properties: [
      { name: "tile_x", value: 42 },
      { name: "tile_y", value: 31 },
      { name: "target_map", value: "rivervale" },
      { name: "target_spawn", value: "from-harbor" },
      { name: "label", value: "warp-harbor-rivervale" },
    ],
  },
  {
    name: "hs-exit-lantern-lark",
    type: "door",
    x: 1536,
    y: 1536,
    width: 64,
    height: 64,
    properties: [
      { name: "tile_x", value: 24 },
      { name: "tile_y", value: 23 },
      { name: "target_map", value: "lantern_lark" },
      { name: "target_spawn", value: "entry" },
      { name: "label", value: "Lantern & Lark" },
    ],
  },
  {
    name: "ysra-venn",
    type: "npc",
    x: 3072,
    y: 2176,
    width: 64,
    height: 64,
    properties: [
      { name: "npc_id", value: "ysra-venn" },
      { name: "tile_x", value: 48 },
      { name: "tile_y", value: 33 },
    ],
  },
  {
    name: "hs-npc-ysra-venn",
    type: "hotspot",
    x: 3072,
    y: 2176,
    width: 64,
    height: 64,
    properties: [
      { name: "hotspot_id", value: "hs-npc-ysra-venn" },
      { name: "tile_x", value: 48 },
      { name: "tile_y", value: 33 },
    ],
  },
]

describe("world2d map object placement", () => {
  it("reads NPC, door, travel, spawn, and hotspot tiles from the object layer", () => {
    const parsed = parseMapObjects(harborObjects, { tilewidth: 64, scale: 0.5 })
    expect(parsed.spawns[0]).toMatchObject({ id: "default", tileX: 45, tileY: 28 })
    expect(parsed.doors.map((door) => door.kind).sort()).toEqual(["door", "travel"])
    const warp = parsed.doors.find((door) => door.kind === "travel")
    expect(warp).toMatchObject({
      id: "warp-harbor-rivervale",
      x: 42 * 32,
      y: 31 * 32,
      width: 32,
      height: 32,
      targetMap: "rivervale",
      targetSpawn: "from-harbor",
    })
    const door = parsed.doors.find((item) => item.kind === "door")
    expect(door).toMatchObject({ x: 24 * 32, y: 23 * 32, label: "Lantern & Lark" })
    expect(parsed.npcs).toEqual([
      expect.objectContaining({ npcId: "ysra-venn", tileX: 48, tileY: 33 }),
    ])
    expect(parsed.hotspots).toEqual([
      expect.objectContaining({ hotspotId: "hs-ysra", tileX: 48, tileY: 33 }),
    ])
  })

  it("places quest markers on the map NPC tile instead of scene norms", () => {
    const markers = desiredActorMarkersFromMap(
      [{ npcId: "ysra-venn", hotspotId: "hs-npc-ysra-venn", tileX: 48, tileY: 33 }],
      {},
    )
    expect(markers[0]).toMatchObject({
      npcId: "ysra-venn",
      hotspotId: "hs-ysra",
      tileX: 48,
      tileY: 33,
      pinKind: "available",
    })
    expect(markers[0]?.x).toBe(48 * 32 + 16)
    expect(markers[0]?.y).toBe(33 * 32 + 16)
  })

  it("exposes scaled map objects from the loaded contract", () => {
    const contract = readMapContract({
      width: 96,
      height: 54,
      tilewidth: 64,
      tileheight: 64,
      tilesets: [],
      layers: [
        { name: "ground", type: "tilelayer", width: 96, height: 54, data: Array(96 * 54).fill(1) },
        { name: "objects", type: "objectgroup", objects: harborObjects },
      ],
    })
    expect(contract.objects.npcs[0]?.tileX).toBe(48)
    expect(contract.objects.doors[0]?.x).toBe(42 * 32)
    expect(contract.layerScale).toBe(0.5)
  })
})
