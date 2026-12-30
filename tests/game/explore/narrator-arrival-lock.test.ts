/**
 * WAEG-18 fix 3: narrator/map arrivals (confirmMapArrivalInMemory) respect the G1 lock both ways.
 */
import { describe, expect, it } from "vitest"
import {
  confirmMapArrivalInMemory,
  resolveTravel,
  readExploreTravelWorldState,
} from "@/lib/game/explore/travel-resolve"
import type { LocationId } from "@/lib/game/locations"

const docks = "loc_harbor_docks" as LocationId
const bridge = "loc_lantern_bridge" as LocationId

function mem(at: LocationId, flags: string[] = []) {
  return {
    world: { currentLocationId: at, discoveredLocationIds: [at] },
    scene: { where: at === docks ? "Harbor Docks" : "The Lantern Bridge" },
    questFlags: flags,
  } as Record<string, unknown>
}
const here = (m: Record<string, unknown>) => (m.world as { currentLocationId?: string }).currentLocationId
const reload = (m: Record<string, unknown>) => JSON.parse(JSON.stringify(m)) as Record<string, unknown>

describe("narrator arrival vs G1 lockedUntil", () => {
  for (const [from, to] of [[docks, bridge], [bridge, docks]] as const) {
    it(from + " -> " + to + ": narrator arrival refused while locked, same as a walk", () => {
      const m = mem(from)
      const walk = resolveTravel({ from, to, mode: "walk" }, readExploreTravelWorldState(m, from), m)
      expect(walk.ok).toBe(false)
      expect(here(confirmMapArrivalInMemory(m, to))).toBe(from)
      // the live narrator caller passes respectLocks; same result
      expect(here(confirmMapArrivalInMemory(m, to, { respectLocks: true }))).toBe(from)
    })

    it(from + " -> " + to + ": reload after a refused arrival keeps the original location", () => {
      const refused = confirmMapArrivalInMemory(mem(from), to)
      expect(here(reload(refused))).toBe(from)
    })

    it(from + " -> " + to + ": allowed once chapter_2_complete is set", () => {
      expect(here(confirmMapArrivalInMemory(mem(from, ["chapter_2_complete"]), to))).toBe(to)
    })
  }

  it("hyphenated and region id forms of the locked crossing are refused too", () => {
    expect(here(confirmMapArrivalInMemory(mem(bridge), "loc-harbor-docks" as LocationId))).toBe(bridge)
    expect(here(confirmMapArrivalInMemory(mem(docks), "rivervale" as LocationId))).toBe(docks)
  })

  it("other unlocked arrivals still work", () => {
    const garden = "loc_moon_garden" as LocationId
    const out = confirmMapArrivalInMemory(mem(docks), garden)
    expect(here(out)).toBe(garden)
    const quay = "loc_rivervale_quays" as LocationId
    expect(here(confirmMapArrivalInMemory(mem(bridge), quay))).toBe(quay)
  })

  it("arriving at the current location is a no-op move", () => {
    expect(here(confirmMapArrivalInMemory(mem(bridge), bridge))).toBe(bridge)
  })
})
