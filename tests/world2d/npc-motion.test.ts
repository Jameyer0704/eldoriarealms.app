import { describe, expect, it } from "vitest"
import { spawnNpcs } from "@/lib/world2d/npc"

describe("world2d NPC motion", () => {
  it("faces the direction of travel while wandering", () => {
    const scene = {
      add: {
        sprite(x: number, y: number) {
          const sprite = {
            x,
            y,
            setDepth() {
              return sprite
            },
            setPosition(nx: number, ny: number) {
              sprite.x = nx
              sprite.y = ny
              return sprite
            },
            setFlipX() {
              return sprite
            },
          }
          return sprite
        },
      },
    }
    const npcs = spawnNpcs(scene, null, [
      {
        type: "npc",
        x: 64,
        y: 64,
        properties: [
          { name: "npc_id", value: "kael-thornmantle" },
          { name: "behavior", value: "wander" },
          { name: "radius_tiles", value: 2 },
        ],
      },
    ])
    const seen = new Set<string>()
    let walked = 0
    for (let i = 0; i < 60; i++) {
      npcs.update(250, { x: 400, y: 400 })
      const actor = npcs.actors[0]
      if (actor?.state.mode === "walk") walked += 1
      if (actor?.state.facing) seen.add(actor.state.facing)
    }
    expect(walked).toBeGreaterThan(0)
    expect(seen.size).toBeGreaterThanOrEqual(2)
  })
})
