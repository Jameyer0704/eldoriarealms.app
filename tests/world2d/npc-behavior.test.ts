import { describe, expect, it } from "vitest"
import {
  createNpcBehaviorState,
  facingToward,
  stepNpcBehavior,
} from "@/lib/world2d/npc/behavior"
import { parseNpcSpawns } from "@/lib/world2d/npc/parse"
import { nearestInRange } from "@/lib/world2d/npc/proximity"
import { collisionGridFromMap, parsePathTiles } from "@/lib/world2d/npc/tiled"
import { npcAnimationDefs } from "@/lib/world2d/npc/sprites"
import type { CollisionGrid } from "@/lib/world2d/types"

function openGrid(cols = 16, rows = 16): CollisionGrid {
  return {
    cols,
    rows,
    walkable: Array.from({ length: rows }, () => Array.from({ length: cols }, () => true)),
  }
}

function wallGrid(): CollisionGrid {
  const grid = openGrid()
  for (let row = 0; row < grid.rows; row++) grid.walkable[row]![8] = false
  return grid
}

describe("npc behavior state machine", () => {
  it("idle NPCs stay put", () => {
    const start = createNpcBehaviorState({ behavior: "idle", x: 48, y: 64 })
    const next = stepNpcBehavior(start, {
      dtMs: 500,
      player: { x: 400, y: 400 },
      playerRangePx: 48,
      collision: openGrid(),
    })
    expect(next.x).toBe(48)
    expect(next.y).toBe(64)
    expect(next.mode).toBe("idle")
  })

  it("stops and faces the player when in range", () => {
    const start = createNpcBehaviorState({
      behavior: "wander",
      x: 80,
      y: 80,
      radiusTiles: 4,
    })
    start.mode = "walk"
    start.targetX = 200
    start.targetY = 80
    const next = stepNpcBehavior(start, {
      dtMs: 200,
      player: { x: 90, y: 80 },
      playerRangePx: 48,
      collision: openGrid(),
    })
    expect(next.mode).toBe("talk")
    expect(next.facing).toBe("right")
    expect(next.x).toBe(80)
  })

  it("wander stays within radius_tiles of home", () => {
    let state = createNpcBehaviorState({
      behavior: "wander",
      x: 80,
      y: 80,
      radiusTiles: 2,
    })
    const rng = (() => {
      let n = 0
      return () => {
        n += 0.17
        return n % 1
      }
    })()
    for (let i = 0; i < 40; i++) {
      state = stepNpcBehavior(state, {
        dtMs: 250,
        player: { x: 900, y: 900 },
        playerRangePx: 8,
        collision: openGrid(),
        rng,
      })
      const dist = Math.hypot(state.x - 80, state.y - 80) / 32
      expect(dist).toBeLessThanOrEqual(2.6)
    }
  })

  it("patrol walks toward the next path tile", () => {
    let state = createNpcBehaviorState({
      behavior: "patrol",
      x: 16,
      y: 32,
      path: [
        { x: 0, y: 0 },
        { x: 4, y: 0 },
      ],
    })
    state.pauseMs = 0
    for (let i = 0; i < 30; i++) {
      state = stepNpcBehavior(state, {
        dtMs: 200,
        player: { x: 900, y: 900 },
        playerRangePx: 8,
        collision: openGrid(),
      })
    }
    expect(state.x).toBeGreaterThan(16)
  })

  it("does not walk through a collision wall", () => {
    let state = createNpcBehaviorState({
      behavior: "patrol",
      x: 7 * 32 + 16,
      y: 4 * 32,
      path: [
        { x: 7, y: 3 },
        { x: 10, y: 3 },
      ],
    })
    state.pauseMs = 0
    for (let i = 0; i < 40; i++) {
      state = stepNpcBehavior(state, {
        dtMs: 200,
        player: null,
        playerRangePx: 8,
        collision: wallGrid(),
      })
    }
    expect(state.x).toBeLessThan(8 * 32)
  })

  it("faces using the dominant axis", () => {
    expect(facingToward({ x: 0, y: 0 }, { x: 0, y: 10 })).toBe("down")
    expect(facingToward({ x: 0, y: 0 }, { x: 0, y: -10 })).toBe("up")
    expect(facingToward({ x: 0, y: 0 }, { x: -4, y: 1 })).toBe("left")
  })
})

describe("npc proximity and tiled parsing", () => {
  it("returns the nearest actor inside range", () => {
    const hit = nearestInRange(
      [
        { id: "a", x: 0, y: 0 },
        { id: "b", x: 10, y: 0 },
      ],
      { x: 9, y: 0 },
      20,
    )
    expect(hit?.actor.id).toBe("b")
    expect(nearestInRange([{ id: "a", x: 0, y: 0 }], { x: 100, y: 0 }, 20)).toBeNull()
  })

  it("parses npc objects with Tiled properties and 64px maps", () => {
    const map = { tilewidth: 64, width: 96, height: 54 }
    const objects = [
      {
        type: "npc",
        x: 128,
        y: 256,
        properties: [
          { name: "npc_id", value: "gran-hesk" },
          { name: "sprite", value: "npc-gran-hesk" },
          { name: "behavior", value: "wander" },
          { name: "radius_tiles", value: 3 },
          { name: "path", value: "2,4;5,4" },
        ],
      },
      {
        class: "quest_giver",
        x: 64,
        y: 64,
        properties: { npc_id: "ysra-venn", quest_id: "q-harbor-ysra-crossing" },
      },
    ]
    const spawns = parseNpcSpawns(map, objects)
    expect(spawns).toHaveLength(2)
    expect(spawns[0]?.npcId).toBe("gran-hesk")
    expect(spawns[0]?.behavior).toBe("wander")
    expect(spawns[0]?.x).toBe(64)
    expect(spawns[0]?.y).toBe(128)
    expect(spawns[1]?.questGiver).toBe(true)
    expect(spawns[1]?.npcId).toBe("ysra-venn")
    expect(spawns[1]?.hotspotId).toBe("hs-ysra")
  })

  it("canonicalizes shipped npc object ids onto the map feet", () => {
    const map = { tilewidth: 32, width: 96, height: 54 }
    const spawns = parseNpcSpawns(map, [
      {
        type: "npc",
        x: 1696,
        y: 928,
        properties: [{ name: "npc_id", value: "hs-npc-ysra-venn" }],
      },
    ])
    expect(spawns[0]?.npcId).toBe("ysra-venn")
    expect(spawns[0]?.hotspotId).toBe("hs-ysra")
    expect(spawns[0]?.x).toBe(1696)
    expect(spawns[0]?.y).toBe(928)
  })

  it("reads a collision layer where non-zero gids block", () => {
    const map = {
      width: 2,
      height: 2,
      tilewidth: 32,
      layers: [{ name: "collision", data: [0, 4, 0, 0] }],
    }
    const grid = collisionGridFromMap(map)
    expect(grid.walkable[0]?.[0]).toBe(true)
    expect(grid.walkable[0]?.[1]).toBe(false)
  })

  it("parses patrol paths", () => {
    expect(parsePathTiles("1,2;3,4", { tilewidth: 32 })).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ])
  })
})

describe("npc animation frames", () => {
  it("registers 4-direction walk and idle cycles with at least 4 frames", () => {
    const defs = npcAnimationDefs("npc-gran-hesk")
    expect(defs).toHaveLength(8)
    for (const def of defs) {
      expect(def.frames.length).toBeGreaterThanOrEqual(4)
    }
    expect(defs.some((d) => d.key === "npc-gran-hesk-walk-left")).toBe(true)
    expect(defs.some((d) => d.key === "npc-gran-hesk-idle-up")).toBe(true)
  })
})
