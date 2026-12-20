import { describe, expect, it } from "vitest"
import type { LocationId } from "@/lib/game/locations"
import { allLocationsReachableFromHarbor } from "@/lib/game/location-presence"
import { TURNS_PER_CLOCK_STEP } from "@/lib/game/world-clock"
import { applyTravelClockTurns } from "@/lib/game/explore/travel-clock"
import {
  buildRegionMapModel,
  exitTravelTurns,
  shortestTravelPath,
} from "@/lib/game/explore/travel-graph"
import {
  destinationCardCopy,
  readExploreTravelWorldState,
  resolveTravel,
  travelBlockedMessage,
} from "@/lib/game/explore/travel-resolve"

const docks = "loc_harbor_docks" as LocationId
const lark = "loc_lantern_lark" as LocationId
const garden = "loc_moon_garden" as LocationId

describe("explore travel graph", () => {
  it("hides unrevealed exits from the region map edges", () => {
    const memory: Record<string, unknown> = { questFlags: {} }
    const state = readExploreTravelWorldState(memory, docks)
    const model = buildRegionMapModel("harbor_estuary", state, memory)
    const hiddenTarget = "loc_moonpetal_grove"
    expect(model.edges.some((e) => e.to === hiddenTarget)).toBe(false)
    const revealed = { questFlags: { grove_found: true } }
    const model2 = buildRegionMapModel("harbor_estuary", state, revealed)
    expect(model2.edges.some((e) => e.to === hiddenTarget)).toBe(true)
  })

  it("uses locked copy on destination cards", () => {
    expect(destinationCardCopy("locked", "the tide gate")).toBe("Not yet. the tide gate")
  })

  it("refuses single-step walk to non-adjacent locations", () => {
    const memory = { questFlags: {} }
    const state = readExploreTravelWorldState(memory, docks)
    const result = resolveTravel(
      { from: docks, to: "loc_salt_archive" as LocationId, mode: "walk" },
      state,
      memory,
    )
    expect(result.ok).toBe(false)
  })

  it("charges at most one story turn on walk travel", () => {
    const memory: Record<string, unknown> = { questFlags: {} }
    const state = readExploreTravelWorldState(memory, docks)
    const result = resolveTravel({ from: docks, to: garden, mode: "walk" }, state, memory)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.storyTurns).toBe(1)
      expect(result.travelClockTurns).toBe(exitTravelTurns(docks, { to: garden, label: "", turns: 1 }))
    }
  })

  it("fast travel skips story turns but advances travel clock along the path", () => {
    const memory: Record<string, unknown> = {
      questFlags: {},
      placeVisits: {
        [garden]: { visits: 2 },
        [lark]: { visits: 1 },
      },
    }
    let state = readExploreTravelWorldState(memory, docks)
    state = {
      ...state,
      discoveredLocationIds: new Set([docks, lark, garden]),
      placeVisits: new Map([
        [garden, { visits: 2 }],
        [lark, { visits: 1 }],
      ]),
    }
    const result = resolveTravel({ from: docks, to: garden, mode: "fast" }, state, memory)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.storyTurns).toBe(0)
      expect(result.skippedTravelEvent).toBe(true)
      expect(result.fastTravelConfirmation).toMatch(/You know the way/)
      expect(result.travelClockTurns).toBeGreaterThan(0)
    }
  })

  it("refuses travel during combat or pending roll", () => {
    expect(travelBlockedMessage({ inCombat: true })).toMatch(/Finish the moment/)
    expect(travelBlockedMessage({ pendingRoll: true })).toMatch(/Finish the moment/)
  })
})

describe("travel clock", () => {
  it("advances time bucket every three travel-clock turns", () => {
    const clock = { day: 1, time: "afternoon" as const }
    const travelTicks = 0
    const out = applyTravelClockTurns({ clock, travelTicks, turns: TURNS_PER_CLOCK_STEP })
    expect(out.clock.time).toBe("dusk")
    expect(out.travelTicks).toBe(TURNS_PER_CLOCK_STEP)
  })
})

describe("harbor reachability", () => {
  it("reachability from docks covers every harbor location when hidden exits are revealed", () => {
    const memory = {
      questFlags: {
        grove_found: true,
        manor_garden_door: true,
        archive_key: true,
        ysra_cove_unlocked: true,
        "q-harbor-nerissa-salt-gold:outwit-crown-divers": true,
      },
    }
    expect(allLocationsReachableFromHarbor(memory)).toBe(true)
    const path = shortestTravelPath(docks, "loc_moonpetal_grove" as LocationId, memory)
    expect(path?.path.length).toBeGreaterThan(1)
  })
})
