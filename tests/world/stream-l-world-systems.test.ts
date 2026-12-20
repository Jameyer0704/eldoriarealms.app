import {
  REGION_CATALOG,
  REGION_TRAVEL_ROUTES,
  canTravelRoute,
  evaluateRegionUnlock,
  extraTravelTurnsForDeparture,
  harborStarterLocationIds,
  isRegionUnlocked,
  reachableRegions,
  regionAtmosphereForTime,
  regionById,
  regionIdForGameLocation,
  routesFromRegion,
  travelRoute,
} from "@/lib/world/regions"
import {
  FACTION_CATALOG,
  FACTION_JOIN_MIN_REP,
  FACTION_LEAVE_REP_PENALTY,
  applyReputationDelta,
  canJoinFaction,
  canRankUp,
  evaluateFactionAction,
  factionStandingLabel,
  factionsAreRivals,
  requiresDoubleAgentCheck,
  rivalryReputationShifts,
  worldStateConsequenceForReputation,
} from "@/lib/world/factions"
import { describe, expect, it } from "vitest"

describe("stream L — regions", () => {
  it("defines eight hubs in story order", () => {
    expect(REGION_CATALOG).toHaveLength(8)
    expect(REGION_CATALOG.map((r) => r.batchOrder)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(regionById("harbor_estuary")?.unlock).toEqual({ type: "always" })
  })

  it("maps harbor game locations to harbor estuary", () => {
    expect(regionIdForGameLocation("loc_harbor_docks")).toBe("harbor_estuary")
    expect(harborStarterLocationIds()).toContain("loc_moon_garden")
  })

  it("unlocks rivervale with any starter flag", () => {
    const unlock = regionById("rivervale")!.unlock
    expect(
      evaluateRegionUnlock(unlock, { questFlags: ["q-harbor-act1-complete"], reachedRegions: [] }),
    ).toBe(true)
    expect(
      evaluateRegionUnlock(unlock, { questFlags: [], reachedRegions: [] }),
    ).toBe(false)
  })

  it("blocks travel when destination region is locked", () => {
    const route = travelRoute("rivervale", "llerivalen")
    expect(route).toBeDefined()
    const locked = canTravelRoute(route!, { questFlags: [], reachedRegions: ["harbor_estuary", "rivervale"] })
    expect(locked).toEqual({ ok: false, reason: "destination_locked" })
    const open = canTravelRoute(route!, {
      questFlags: ["unlock_llerivalen"],
      reachedRegions: ["rivervale"],
    })
    expect(open).toEqual({ ok: true, turns: 1 })
  })

  it("lists reachable neighbors from harbor estuary", () => {
    expect(reachableRegions("harbor_estuary", { questFlags: [], reachedRegions: [] })).toEqual([
      "rivervale",
    ])
    expect(routesFromRegion("harbor_estuary")).toHaveLength(1)
    expect(REGION_TRAVEL_ROUTES.some((r) => r.from === "silkwood" && r.to === "ashbound_marches")).toBe(
      true,
    )
  })

  it("isRegionUnlocked respects catalog flags", () => {
    expect(
      isRegionUnlocked("frosthold", { questFlags: ["unlock_frosthold"], reachedRegions: [] }),
    ).toBe(true)
    expect(isRegionUnlocked("frosthold", { questFlags: [], reachedRegions: [] })).toBe(false)
  })

  it("applies time-of-day atmosphere and silkwood travel tax", () => {
    const base = regionById("silkwood")!.mood
    const text = regionAtmosphereForTime(base, "silkwood", "dusk")
    expect(text).toContain(base)
    expect(text).toMatch(/Paths rearrange/)
    expect(extraTravelTurnsForDeparture("silkwood", "dusk")).toBe(1)
    expect(extraTravelTurnsForDeparture("harbor_estuary", "morning")).toBe(0)
  })
})

describe("stream L — factions", () => {
  it("ships five canon factions from the bible", () => {
    expect(FACTION_CATALOG).toHaveLength(5)
    expect(factionsAreRivals("crown", "veiled_circle")).toBe(true)
    expect(factionsAreRivals("crown", "ember_pact")).toBe(false)
  })

  it("labels standing without exposing raw thresholds in UI copy", () => {
    expect(factionStandingLabel(0)).toBe("Unknown")
    expect(factionStandingLabel(1)).toBe("Noticed")
    expect(factionStandingLabel(4)).toBe("Trusted")
  })

  it("enforces join, rank, and leave reputation rules", () => {
    expect(canJoinFaction(0)).toBe(false)
    expect(canJoinFaction(FACTION_JOIN_MIN_REP)).toBe(true)
    expect(canRankUp(2, 1)).toBe(true)
    expect(canRankUp(1, 1)).toBe(false)

    const joinFail = evaluateFactionAction("join", "crown", {
      reputation: { crown: 0 },
      memberships: [],
      currentTurn: 4,
    })
    expect(joinFail).toEqual({ ok: false, reason: "reputation_too_low" })

    const joinOk = evaluateFactionAction("join", "crown", {
      reputation: { crown: 2 },
      memberships: [],
      currentTurn: 4,
    })
    expect(joinOk.ok).toBe(true)

    const rankUp = evaluateFactionAction("rank_up", "crown", {
      reputation: { crown: 2 },
      memberships: [{ factionId: "crown", rank: 1, joinedTurn: 3 }],
      currentTurn: 5,
    })
    expect(rankUp).toMatchObject({ ok: true, membership: { rank: 2 } })

    const leave = evaluateFactionAction("leave", "crown", {
      reputation: { crown: 3 },
      memberships: [{ factionId: "crown", rank: 2, joinedTurn: 3 }],
      currentTurn: 6,
    })
    expect(leave).toMatchObject({
      ok: true,
      reputationDelta: { crown: -FACTION_LEAVE_REP_PENALTY },
    })
  })

  it("blocks double-agent join without deception clearance", () => {
    const blocked = evaluateFactionAction("join", "veiled_circle", {
      reputation: { veiled_circle: 2, crown: 1 },
      memberships: [{ factionId: "crown", rank: 2, joinedTurn: 1 }],
      currentTurn: 10,
    })
    expect(blocked).toEqual({ ok: false, reason: "rival_faction_requires_deception" })
    expect(
      requiresDoubleAgentCheck(
        [{ factionId: "crown", rank: 2 }],
        "veiled_circle",
      ),
    ).toBe(true)
    const cleared = evaluateFactionAction("join", "veiled_circle", {
      reputation: { veiled_circle: 2 },
      memberships: [{ factionId: "crown", rank: 2, joinedTurn: 1 }],
      currentTurn: 10,
      doubleAgentCleared: true,
    })
    expect(cleared.ok).toBe(true)
  })

  it("ripples reputation to rivals on positive shifts", () => {
    expect(rivalryReputationShifts("crown", 2)).toEqual({ veiled_circle: -1 })
    const { reputation, ripple } = applyReputationDelta({ crown: 1, veiled_circle: 2 }, "crown", 2)
    expect(reputation.crown).toBe(3)
    expect(ripple.veiled_circle).toBe(-1)
    expect(reputation.veiled_circle).toBe(1)
  })

  it("surfaces world-state consequence hooks at extremes", () => {
    expect(worldStateConsequenceForReputation("ember_pact", 5)).toMatch(/officers recognize/)
    expect(worldStateConsequenceForReputation("ember_pact", -3)).toMatch(/interfere with travel/)
    expect(worldStateConsequenceForReputation("ember_pact", 1)).toBeNull()
  })
})