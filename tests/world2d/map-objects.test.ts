import { describe, expect, it } from "vitest"
import { mapObjectPositions, tiledObjectTile } from "@/lib/world2d/map-objects"

describe("world2d map object positions", () => {
  it("converts Tiled object pixels to art tiles", () => {
    expect(tiledObjectTile(2880, 1856)).toEqual({ tileX: 45, tileY: 28 })
    expect(tiledObjectTile(3072, 1856)).toEqual({ tileX: 48, tileY: 28 })
  })

  it("returns named npc, door, and warp tiles for each slice region", () => {
    const harbor = mapObjectPositions("harbor_estuary")
    expect(harbor.npcs.find((npc) => npc.name === "ysra-venn")).toMatchObject({
      kind: "npc",
      npcId: "ysra-venn",
      tileX: 48,
      tileY: 33,
    })
    expect(harbor.doors.find((door) => door.name === "hs-exit-lantern-lark")).toMatchObject({
      kind: "door",
      tileX: 24,
      tileY: 23,
      standTileY: 24,
    })
    expect(harbor.warps.find((warp) => warp.name === "warp-harbor-rivervale")).toMatchObject({
      kind: "warp",
      toRegionId: "rivervale",
      tileX: 42,
      tileY: 31,
    })

    const rivervale = mapObjectPositions("rivervale")
    expect(rivervale.npcs.find((npc) => npc.name === "kael-thornmantle")?.tileY).toBe(16)
    expect(rivervale.doors.find((door) => door.name === "hs-exit-rivervale-priory")).toMatchObject({
      tileX: 17,
      tileY: 7,
      standTileY: 8,
    })
    expect(rivervale.warps.find((warp) => warp.name === "warp-rivervale-harbor")).toMatchObject({
      toRegionId: "harbor_estuary",
      tileX: 48,
      tileY: 32,
    })
  })
})
