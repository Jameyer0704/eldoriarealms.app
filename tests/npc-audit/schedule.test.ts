import { describe, expect, it } from "vitest"
import { spawnNpcs } from "@/lib/world2d/npc/index"
import { hasAuthoredSchedule, resolveNpcSchedule, barkLineForNpc } from "@/lib/world2d/npc/schedule"
import { mockScene, loadMap, loadRawKind } from "./helpers"

const TIMES = ["dawn", "morning", "afternoon", "dusk", "night"] as const
const RIVERVALE = "public/world/maps/rivervale.tmj"

describe("NPC schedules", () => {
  it("every Rivervale slice NPC has an authored schedule for every time band", () => {
    for (const id of ["kael-thornmantle", "gran-hesk", "tomas-briar", "isyra-vale", "prior-aldrin", "seraphine-dumont"]) {
      expect(hasAuthoredSchedule(id), id).toBe(true)
      for (const time of TIMES) {
        const slot = resolveNpcSchedule(id, { day: 1, time } as never)
        expect(slot.locationId, id + " " + time).toMatch(/^loc-/)
        expect(Number.isFinite(slot.tileX) && Number.isFinite(slot.tileY)).toBe(true)
      }
    }
  })

  it("schedule locations exist in authored locations", () => {
    const locs = new Set(loadRawKind("locations").map((l) => l.id))
    const bad: string[] = []
    for (const id of ["kael-thornmantle", "gran-hesk", "tomas-briar", "isyra-vale", "prior-aldrin", "seraphine-dumont"])
      for (const time of TIMES) {
        const loc = resolveNpcSchedule(id, { day: 1, time } as never).locationId
        if (!locs.has(loc)) bad.push(id + " " + time + " " + loc)
      }
    expect(bad).toEqual([])
  })

  it("schedule tiles are inside the Rivervale map bounds", () => {
    const map = loadMap(RIVERVALE)
    for (const id of ["kael-thornmantle", "gran-hesk", "tomas-briar", "isyra-vale", "prior-aldrin", "seraphine-dumont"])
      for (const time of TIMES) {
        const s = resolveNpcSchedule(id, { day: 1, time } as never)
        expect(s.tileX >= 0 && s.tileX < map.width, id + " " + time).toBe(true)
        expect(s.tileY >= 0 && s.tileY < map.height, id + " " + time).toBe(true)
      }
  })

  it("Kael moves to the tavern at night and Tomas goes home at dusk", () => {
    expect(resolveNpcSchedule("kael-thornmantle", { day: 1, time: "night" } as never).locationId).toBe("loc-tarnished-flagon")
    expect(resolveNpcSchedule("kael-thornmantle", { day: 1, time: "morning" } as never).locationId).toBe("loc-lantern-bridge")
    expect(resolveNpcSchedule("tomas-briar", { day: 1, time: "night" } as never).locationId).toBe("loc-rivervale-priory")
    expect(resolveNpcSchedule("kael_rivervale", { day: 1, time: "night" } as never).npcId).toBe("kael-thornmantle")
  })

  it("unknown NPC ids get the default schedule and are not treated as authored", () => {
    expect(hasAuthoredSchedule("nobody-xyz")).toBe(false)
    const s = resolveNpcSchedule("nobody-xyz", { day: 1, time: "night" } as never)
    expect(s.npcId).toBe("nobody-xyz")
    expect(barkLineForNpc("nobody-xyz", { day: 1, time: "night" } as never)).toBe("Safe travels.")
  })

  it("runtime repositions a scheduled NPC when the clock changes to night", () => {
    const scene: any = mockScene()
    scene.worldClock = { day: 1, time: "morning" }
    const handle = spawnNpcs(scene as never, loadMap(RIVERVALE), undefined)
    const kael = handle.actors.find((a) => a.npcId === "kael-thornmantle")!
    const day = { x: kael.state.homeX, y: kael.state.homeY }
    handle.setClock?.({ day: 1, time: "night" } as never)
    handle.update(16, { x: 0, y: 0 })
    const night = { x: kael.state.homeX, y: kael.state.homeY }
    expect(night).not.toEqual(day)
    const slot = resolveNpcSchedule("kael-thornmantle", { day: 1, time: "night" } as never)
    expect(night).toEqual({ x: slot.tileX * 32 + 16, y: slot.tileY * 32 + 16 })
  })

  it("Harbor NPCs have no authored schedule (documented gap, not asserted as a bug)", () => {
    expect(hasAuthoredSchedule("ysra-venn")).toBe(false)
  })
})
