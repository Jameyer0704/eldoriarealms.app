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
    for (let i = 0; i < 24; i++) {
      npcs.update(180, { x: 400, y: 400 })
      const actor = npcs.actors[0]
      expect(actor?.state.mode === "walk").toBe(true)
      if (actor?.state.facing) seen.add(actor.state.facing)
    }
    expect(seen.has("left") || seen.has("right")).toBe(true)
    expect(seen.has("up") || seen.has("down")).toBe(true)
  })
})
