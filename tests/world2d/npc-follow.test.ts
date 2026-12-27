import { describe, expect, it } from "vitest"
import { spawnNpcs } from "@/lib/world2d/npc"
import { resolveNpcSchedule } from "@/lib/world2d/npc/schedule"
import type { WorldClock } from "@/lib/game/world-clock"

const BANDS: WorldClock["time"][] = ["dawn", "morning", "afternoon", "dusk", "night"]
const RIVERVALE_NPCS = [
  "kael-thornmantle",
  "gran-hesk",
  "tomas-briar",
  "isyra-vale",
  "prior-aldrin",
  "seraphine-dumont",
]

function mockScene(memory?: unknown) {
  return {
    storyMemory: memory,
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
          setScale() {
            return sprite
          },
          setOrigin() {
            return sprite
          },
        }
        return sprite
      },
    },
  }
}

const MAP = {
  tilewidth: 64,
  width: 96,
  height: 54,
  layers: [{ name: "collision", width: 96, height: 54, data: Array(96 * 54).fill(0) }],
}

describe("Rivervale schedules cover every clock band", () => {
  it("resolves a home tile for each map NPC at every time of day", () => {
    for (const npcId of RIVERVALE_NPCS) {
      for (const time of BANDS) {
        const slot = resolveNpcSchedule(npcId, { day: 1, time })
        expect(slot.npcId).toBe(npcId)
        expect(slot.tileX).toBeGreaterThan(0)
        expect(slot.tileY).toBeGreaterThan(0)
        expect(slot.locationId.length).toBeGreaterThan(3)
      }
    }
  })
})

describe("companion follow", () => {
  it("walks a following companion toward the player instead of staying on schedule", () => {
    const memory = {
      companions: [
        {
          id: "kael_rivervale",
          name: "Kael Thornmantle",
          following: true,
          romanceable: true,
        },
      ],
    }
    const handle = spawnNpcs(
      mockScene(memory) as never,
      MAP,
      [
        {
          type: "npc",
          x: 34 * 64,
          y: 17 * 64,
          properties: [{ name: "npcId", value: "kael-thornmantle" }],
        },
      ],
    )
    const actor = handle.actors[0]!
    const start = { x: actor.x, y: actor.y }
    const player = { x: start.x + 220, y: start.y }
    const before = Math.hypot(start.x - player.x, start.y - player.y)
    for (let i = 0; i < 40; i++) handle.update(100, player)
    const after = Math.hypot(actor.x - player.x, actor.y - player.y)
    expect(before).toBeGreaterThan(180)
    expect(after).toBeLessThan(before - 40)
    expect(Math.hypot(actor.x - start.x, actor.y - start.y)).toBeGreaterThan(40)
  })
})
