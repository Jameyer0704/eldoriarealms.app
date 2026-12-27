import { describe, expect, it } from "vitest"
import { mapObjectPositions } from "@/lib/world2d/map-objects"
import { npcSheetKeyFor } from "@/lib/world2d/npc/sprites"
import {
  RIVERVALE_SLICE_NPC_IDS,
  barkLineForNpc,
  resolveNpcSchedule,
} from "@/lib/world2d/npc/schedule"
import { beginNpcTalk, commitNpcTalk } from "@/lib/world2d/npc/talk"
import { spawnNpcs } from "@/lib/world2d/npc"
import type { WorldClock } from "@/lib/game/world-clock"

const morning: WorldClock = { day: 1, time: "morning" }
const dusk: WorldClock = { day: 1, time: "dusk" }
const night: WorldClock = { day: 1, time: "night" }

describe("Rivervale NPC schedules", () => {
  it("places the three slice NPCs on authored Rivervale tiles", () => {
    const mapIds = mapObjectPositions("rivervale").npcs.map((row) => row.npcId)
    expect(RIVERVALE_SLICE_NPC_IDS).toEqual(["kael-thornmantle", "gran-hesk", "tomas-briar"])
    for (const npcId of RIVERVALE_SLICE_NPC_IDS) {
      expect(mapIds).toContain(npcId)
      expect(npcSheetKeyFor(npcId)).toMatch(/^npc-/)
    }
  })

  it("sends Kael to work by day, the bridge at dusk, and the tavern at night", () => {
    expect(resolveNpcSchedule("kael-thornmantle", morning).place).toBe("work")
    expect(resolveNpcSchedule("kael-thornmantle", dusk).place).toBe("work")
    expect(resolveNpcSchedule("kael_rivervale", night)).toMatchObject({
      npcId: "kael-thornmantle",
      place: "tavern",
      locationId: "loc-tarnished-flagon",
    })
  })

  it("keeps Gran Hesk at the Flagon and moves Tomas between orchard and bridge", () => {
    expect(resolveNpcSchedule("gran-hesk", morning).place).toBe("tavern")
    expect(resolveNpcSchedule("gran-hesk", night).locationId).toBe("loc-tarnished-flagon")
    expect(resolveNpcSchedule("tomas-briar", morning).place).toBe("work")
    expect(resolveNpcSchedule("tomas-briar", night).place).toBe("home")
  })

  it("returns a bark line for the current clock band", () => {
    const line = barkLineForNpc("kael-thornmantle", night)
    expect(line.length).toBeGreaterThan(8)
    expect(line.toLowerCase()).not.toMatch(/nude|sex|undress/)
  })
})

describe("Rivervale companion talk", () => {
  it("builds a DM talk payload for Kael with persona, memory, and relationship", () => {
    const result = beginNpcTalk({
      npcId: "kael-thornmantle",
      mapId: "rivervale",
      locationId: "loc-lantern-bridge",
      clock: dusk,
      memory: {
        npcs: [
          {
            id: "kael_rivervale",
            name: "Kael Thornmantle",
            affection: 2,
            trust: 1,
            tension: 0,
            romanceable: true,
            memory: [{ id: "m1", turn: 1, npcId: "kael_rivervale", kind: "kindness", text: "You shared cider.", weight: 1 }],
          },
        ],
      },
    })
    expect(result.context.npc_id).toBe("kael-thornmantle")
    expect(result.context.name).toBe("Kael Thornmantle")
    expect(result.context.persona).toMatch(/smuggler|loyal|watchful/i)
    expect(result.context.relationship?.affinity).toBe(2)
    expect(result.context.memoryLines?.[0]).toMatch(/cider/)
    expect(result.bond.meters.affinity).toBe(3)
    expect(result.bond.applied).toBe(true)
    expect(result.context.mature).toBe(false)
  })

  it("writes talk affinity back onto story memory and keeps proximity from applying it", () => {
    const memory = {
      clock: { day: 1, time: "dusk" },
      npcs: [
        {
          id: "kael_rivervale",
          name: "Kael Thornmantle",
          affection: 2,
          trust: 1,
          tension: 0,
          romanceable: true,
        },
      ],
    }
    const talk = commitNpcTalk({
      npcId: "kael-thornmantle",
      mapId: "rivervale",
      locationId: "loc-lantern-bridge",
      memory,
    })
    expect(talk.mature).toBe(false)
    expect(memory.npcs[0]?.affection).toBe(3)

    const scene = {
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
    const handle = spawnNpcs(
      scene as never,
      {
        tilewidth: 64,
        width: 96,
        height: 54,
        layers: [{ name: "collision", width: 96, height: 54, data: Array(96 * 54).fill(0) }],
      },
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
    handle.nearest({ x: actor.x, y: actor.y }, 64)
    expect(memory.npcs[0]?.affection).toBe(3)
  })

  it("moves scheduled NPCs when the world clock changes", () => {
    const sprites: Array<{ x: number; y: number }> = []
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
            setScale() {
              return sprite
            },
            setOrigin() {
              return sprite
            },
          }
          sprites.push(sprite)
          return sprite
        },
      },
    }
    const handle = spawnNpcs(
      scene as never,
      {
        tilewidth: 64,
        width: 96,
        height: 54,
        layers: [{ name: "collision", width: 96, height: 54, data: Array(96 * 54).fill(0) }],
      },
      [
        {
          type: "npc",
          x: 34 * 64,
          y: 17 * 64,
          properties: [{ name: "npcId", value: "kael-thornmantle" }],
        },
      ],
    )
    handle.setClock?.(night)
    handle.update(16, { x: 0, y: 0 })
    const tavern = resolveNpcSchedule("kael-thornmantle", night)
    const actor = handle.actors[0]!
    const dist = Math.hypot(actor.x - (tavern.tileX * 32 + 16), actor.y - (tavern.tileY * 32 + 16))
    expect(dist).toBeLessThan(96)
  })
})
