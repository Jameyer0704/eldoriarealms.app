import { describe, expect, it } from "vitest"
import { tileCenterPx } from "@/lib/world2d/collision-grid"
import { interiorMapIdForDoor, interiorMapIdForLocation } from "@/lib/world2d/interior-maps"
import { mapObjectPositions } from "@/lib/world2d/map-objects"
import { parseNpcSpawns } from "@/lib/world2d/npc/parse"
import { placeNpcSpawnsFromMapObjects } from "@/lib/world2d/npc/placement"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import { parseInteractables } from "@/lib/world2d/interact/objects"
import { readFileSync } from "node:fs"
import path from "node:path"

function loadMap(name: string) {
  return JSON.parse(readFileSync(path.join(process.cwd(), "public/world/maps", name), "utf8")) as {
    tilewidth: number
    width: number
    height: number
    layers: Array<{ type?: string; objects?: unknown[] }>
  }
}

describe("NPC placement from Lyra map objects", () => {
  it("places harbor NPCs on mapObjectPositions tiles and wanders by default", () => {
    const harbor = loadMap("harbor_estuary.tmj")
    const placed = placeNpcSpawnsFromMapObjects(harbor, parseNpcSpawns(harbor, harbor))
    const positions = mapObjectPositions("harbor_estuary").npcs
    expect(placed).toHaveLength(positions.length)
    for (const pos of positions) {
      const spawn = placed.find((row) => row.npcId === pos.npcId)
      const feet = tileCenterPx(pos.tileX, pos.tileY)
      expect(spawn?.x).toBe(feet.x)
      expect(spawn?.y).toBe(feet.y)
      expect(spawn?.behavior).toBe("wander")
    }
  })

  it("adopts host fallback actors instead of drawing a second sprite", () => {
    const created: string[] = []
    const hostSprite = {
      x: 0,
      y: 0,
      anims: { play() { return this } },
      scene: { anims: { exists: () => true } },
      setScale() { return this },
      setOrigin() { return this },
      setDepth() { return this },
      setTexture() { return this },
      setPosition(nx: number, ny: number) {
        this.x = nx
        this.y = ny
        return this
      },
    }
    const scene = {
      add: {
        sprite: (x: number, y: number) => {
          created.push("new")
          return { ...hostSprite, x, y }
        },
      },
      textures: { exists: () => false },
      anims: { exists: () => true, create: () => undefined },
      npcActors: new Map([
        [
          "ysra-venn",
          {
            snapshot: { npcId: "ysra-venn", x: 10, y: 10 },
            sprite: hostSprite,
          },
        ],
      ]),
    }
    const harbor = loadMap("harbor_estuary.tmj")
    const handle = spawnNpcs(scene as never, harbor, harbor)
    expect(created).toEqual([])
    expect(handle.actors).toHaveLength(1)
    expect(handle.actors[0]?.npcId).toBe("ysra-venn")
    const tile = mapObjectPositions("harbor_estuary").npcs.find((row) => row.npcId === "ysra-venn")!
    const feet = tileCenterPx(tile.tileX, tile.tileY)
    expect(handle.actors[0]?.x).toBe(feet.x)
    expect(handle.actors[0]?.y).toBe(feet.y)
  })

  it("parses interior signs, chests, and quest givers", () => {
    const lark = loadMap("lantern_lark.tmj")
    const items = parseInteractables(lark, lark)
    expect(items.some((item) => item.kind === "sign" && item.text?.includes("guest book"))).toBe(true)
    expect(items.some((item) => item.kind === "chest" && item.lootId === "i-honey-cakes" && item.id === "hs-cellar-crates")).toBe(true)
    expect(items.some((item) => item.kind === "quest_giver" && item.npcId === "miri-lark")).toBe(true)
    expect(interiorMapIdForLocation("loc-lantern-lark")).toBe("lantern_lark")
    expect(interiorMapIdForDoor({ id: "hs-exit-lantern-lark" })).toBe("lantern_lark")
  })
})
