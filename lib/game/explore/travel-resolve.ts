import type { ExploreScene } from "@/lib/game/explore/schema"
import type { LocationId } from "@/lib/game/locations"
import { locationById, resolveLocationId } from "@/lib/game/locations"
import { aliasLocationId, sameLocationId } from "@/lib/game/location-id"
import { hasQuestFlag } from "@/lib/game/location-presence"
import {
  applyTravelClockTurns,
  formatTimePassage,
  sumEdgeTravelTurns,
} from "@/lib/game/explore/travel-clock"
import {
  exitTravelTurns,
  neighbors,
  shortestTravelPath,
} from "@/lib/game/explore/travel-graph"
import type {
  ExploreTravelWorldState,
  PlaceVisitRecord,
  TravelBlockers,
  TravelRequest,
  TravelResult,
} from "@/lib/game/explore/travel-types"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import type { RegionId } from "@/lib/world/regions/types"
import { lockedTravelMessage } from "@/lib/game/explore/travel-lock-message"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { placeLabel } from "@/lib/game/place-label"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function readExploreTravelWorldState(
  memory: Record<string, unknown> | null | undefined,
  currentLocationId: LocationId,
): ExploreTravelWorldState {
  const clockRaw = memory?.clock
  const clock =
    isRecord(clockRaw) && typeof clockRaw.day === "number" && typeof clockRaw.time === "string"
      ? {
          day: Math.max(1, Math.floor(clockRaw.day)),
          time: clockRaw.time as ExploreTravelWorldState["clock"]["time"],
        }
      : { day: 1, time: "dusk" as const }

  const currentId = resolveLocationId(currentLocationId) ?? currentLocationId
  const discovered = new Set<LocationId>()
  discovered.add(currentId)
  const rememberPlace = (raw: string) => {
    const resolved = resolveLocationId(raw)
    if (resolved) discovered.add(resolved)
  }
  if (isRecord(memory?.world) && Array.isArray(memory.world.discoveredLocationIds)) {
    for (const id of memory.world.discoveredLocationIds) {
      if (typeof id === "string") rememberPlace(id)
    }
  }
  if (Array.isArray(memory?.places)) {
    for (const place of memory.places) {
      if (typeof place === "string") rememberPlace(place)
    }
  }

  const placeVisits = new Map<LocationId, PlaceVisitRecord>()
  const visitsRaw = memory?.placeVisits
  if (isRecord(visitsRaw)) {
    for (const [key, value] of Object.entries(visitsRaw)) {
      if (!isRecord(value)) continue
      const resolved = resolveLocationId(key)
      if (!resolved) continue
      const visits = typeof value.visits === "number" ? value.visits : 0
      const previous = placeVisits.get(resolved)
      placeVisits.set(resolved, {
        visits: Math.max(previous?.visits ?? 0, visits),
        lastTurn:
          typeof value.lastTurn === "number"
            ? value.lastTurn
            : previous?.lastTurn,
        memory: typeof value.memory === "string" ? value.memory : previous?.memory,
      })
    }
  }

  const questFlags = new Set<string>()
  const rawFlags = memory?.questFlags
  if (Array.isArray(rawFlags)) {
    for (const flag of rawFlags) {
      if (typeof flag === "string" && flag) questFlags.add(flag)
    }
  } else if (isRecord(rawFlags)) {
    for (const [key, value] of Object.entries(rawFlags)) {
      if (value) questFlags.add(key)
    }
  }

  const explore = isRecord(memory?.explore) ? memory.explore : {}
  const travelTicks =
    typeof explore.travelTicks === "number" ? Math.max(0, Math.floor(explore.travelTicks)) : 0

  const reached = new Set<RegionId>()
  const world = isRecord(memory?.world) ? memory.world : {}
  if (Array.isArray(world.reachedRegionIds)) {
    for (const r of world.reachedRegionIds) {
      if (typeof r === "string") reached.add(r as never)
    }
  }
  reached.add(regionIdForGameLocation(currentId))

  return {
    currentLocationId: currentId,
    discoveredLocationIds: discovered,
    placeVisits,
    questFlags,
    clock,
    travelTicks,
    reachedRegions: reached,
  }
}

export function travelBlockedMessage(blockers: TravelBlockers | undefined): string | null {
  if (!blockers) return null
  if (blockers.inCombat || blockers.pendingRoll) {
    return "Finish the moment you're in before you travel."
  }
  if (blockers.draftUnsent) {
    return "Send or clear your draft to travel."
  }
  if (blockers.paused) return "Travel is paused. You can still browse the map."
  if (blockers.streaming) return "Finish the moment you're in before you travel."
  return null
}

function recordVisit(
  visits: ReadonlyMap<LocationId, PlaceVisitRecord>,
  locationId: LocationId,
): Map<LocationId, PlaceVisitRecord> {
  const next = new Map(visits)
  const prev = next.get(locationId)
  next.set(locationId, { visits: (prev?.visits ?? 0) + 1, lastTurn: (prev?.lastTurn ?? 0) + 1 })
  return next
}

export function resolveTravel(
  request: TravelRequest,
  state: ExploreTravelWorldState,
  memory: Record<string, unknown> | null,
): TravelResult {
  const blocked = travelBlockedMessage(request.blockers)
  if (blocked) return { ok: false, refused: blocked }

  const from = (resolveLocationId(request.from) ?? request.from) as LocationId
  const to = (resolveLocationId(request.to) ?? request.to) as LocationId
  const current = (resolveLocationId(state.currentLocationId) ?? state.currentLocationId) as LocationId
  const mode = request.mode
  if (from !== current && !sameLocationId(from, current)) {
    return { ok: false, refused: "You are not there." }
  }

  const departRegion = regionIdForGameLocation(from)

  if (mode === "walk") {
    const step = neighbors(from, memory).find((n) => n.to === to || sameLocationId(n.to, to))
    if (!step) return { ok: false, refused: "That way is not open." }
    if (step.exit.lockedUntil && !hasQuestFlag(memory, step.exit.lockedUntil)) {
      return { ok: false, refused: lockedTravelMessage(to, step.exit.lockedUntil) }
    }
    const travelClockTurns = step.travelTurns
    const storyTurns = travelClockTurns > 0 ? 1 : 0
    const afterClock = applyTravelClockTurns({
      clock: state.clock,
      travelTicks: state.travelTicks,
      turns: travelClockTurns,
      departingRegionId: departRegion,
    })
    const discovered = [...state.discoveredLocationIds]
    if (!discovered.includes(to)) discovered.push(to)
    const placeVisits = recordVisit(state.placeVisits, to)
    const destName = locationById(to).name
    return {
      ok: true,
      to,
      mode,
      storyTurns,
      travelClockTurns,
      clock: afterClock.clock,
      travelTicks: afterClock.travelTicks,
      discoveredLocationIds: discovered,
      placeVisits,
      reachedRegions: [...new Set([...state.reachedRegions, regionIdForGameLocation(to)])],
      statusLine: `On the way to ${destName}…`,
      skippedTravelEvent: false,
    }
  }

  const visits = state.placeVisits.get(to)?.visits ?? 0
  const discovered = state.discoveredLocationIds.has(to)
  if (!discovered || visits < 1) {
    return { ok: false, refused: "You have not walked that path before." }
  }

  const path = shortestTravelPath(from, to, memory)
  if (!path) return { ok: false, refused: "That way is not open." }

  for (let i = 0; i < path.path.length - 1; i += 1) {
    const a = path.path[i]!
    const b = path.path[i + 1]!
    const edge = neighbors(a, memory).find((n) => n.to === b)
    if (edge?.exit.lockedUntil && !hasQuestFlag(memory, edge.exit.lockedUntil)) {
      return { ok: false, refused: lockedTravelMessage(b, edge.exit.lockedUntil) }
    }
  }

  const travelClockTurns = sumEdgeTravelTurns(path.costs)
  const before = state.clock
  const afterClock = applyTravelClockTurns({
    clock: state.clock,
    travelTicks: state.travelTicks,
    turns: travelClockTurns,
    departingRegionId: departRegion,
  })
  const placeVisits = recordVisit(state.placeVisits, to)
  const timeText = formatTimePassage(before, afterClock.clock)
  const destName = locationById(to).name

  return {
    ok: true,
    to,
    mode: "fast",
    storyTurns: 0,
    travelClockTurns,
    clock: afterClock.clock,
    travelTicks: afterClock.travelTicks,
    discoveredLocationIds: [...state.discoveredLocationIds],
    placeVisits,
    reachedRegions: [...state.reachedRegions],
    statusLine: `Arrived at ${destName}.`,
    fastTravelConfirmation: `You know the way. Time passes: ${timeText}.`,
    skippedTravelEvent: true,
  }
}

export function applyTravelToMemory(
  memory: Record<string, unknown>,
  result: Extract<TravelResult, { ok: true }>,
): Record<string, unknown> {
  const deferArrival = result.storyTurns > 0 && !result.skippedTravelEvent
  const world = isRecord(memory.world) ? { ...memory.world } : {}
  const discovered = new Set<string>(
    Array.isArray(world.discoveredLocationIds) ? world.discoveredLocationIds.map(String) : [],
  )
  for (const id of result.discoveredLocationIds) discovered.add(id)
  world.discoveredLocationIds = [...discovered]
  if (!deferArrival) {
    world.currentLocationId = result.to
    world.reachedRegionIds = [...new Set(result.reachedRegions)]
  }

  const placeVisits = isRecord(memory.placeVisits) ? { ...memory.placeVisits } : {}
  if (!deferArrival) {
    for (const [id, rec] of result.placeVisits.entries()) {
      placeVisits[id] = rec
    }
  }

  const explore = isRecord(memory.explore) ? { ...memory.explore } : {}
  explore.travelTicks = result.travelTicks
  if (deferArrival) {
    explore.pendingTravel = {
      to: result.to,
      from: world.currentLocationId ?? memory.location,
      mode: result.mode,
    }
  } else if ("pendingTravel" in explore) {
    delete explore.pendingTravel
  }

  const next: Record<string, unknown> = {
    ...memory,
    clock: {
      ...result.clock,
      turnCount:
        memory.clock && isRecord(memory.clock) ? memory.clock.turnCount : undefined,
    },
    world,
    placeVisits,
    explore,
  }
  if (!deferArrival) {
    next.location = locationById(result.to).stop ?? locationById(result.to).name
  }
  return next
}

function arrivalRecord(to: LocationId) {
  try {
    return locationById(to)
  } catch {
    const resolved = resolveLocationId(to)
    if (!resolved) throw new Error(`Unknown location: ${to}`)
    return locationById(resolved)
  }
}

/** Commit a map/DM arrival into explore + world fields (clears deferred walk state). */
export function confirmMapArrivalInMemory(
  memory: Record<string, unknown>,
  to: LocationId,
  opts?: { respectLocks?: boolean },
): Record<string, unknown> {
  const record = arrivalRecord(to)
  const rawFrom = isRecord(memory.world) && typeof memory.world.currentLocationId === "string"
    ? memory.world.currentLocationId
    : undefined
  const fromId = rawFrom ? (resolveLocationId(rawFrom) ?? (rawFrom as LocationId)) : null
  // Narrator/map arrivals obey the same edge locks as a walk, in both directions.
  if (fromId && !sameLocationId(fromId, record.id)) {
    const directEdge = neighbors(fromId, memory).find(
      (n) => n.to === record.id || sameLocationId(n.to, record.id),
    )
    if (directEdge?.exit.lockedUntil && !hasQuestFlag(memory, directEdge.exit.lockedUntil)) {
      return memory
    }
    const route = shortestTravelPath(fromId, record.id, memory)
    if (route) {
      for (let i = 0; i < route.path.length - 1; i += 1) {
        const edge = neighbors(route.path[i]!, memory).find((n) => n.to === route.path[i + 1])
        if (edge?.exit.lockedUntil && !hasQuestFlag(memory, edge.exit.lockedUntil)) {
          return memory
        }
      }
    }
  }
  const label = record.stop ?? record.name
  const world = isRecord(memory.world) ? { ...memory.world } : {}
  world.currentLocationId = record.id
  const explore = isRecord(memory.explore) ? { ...memory.explore } : {}
  if ("pendingTravel" in explore) delete explore.pendingTravel
  const scene = isRecord(memory.scene) ? { ...memory.scene, where: label } : { where: label }
  return { ...memory, world, explore, scene, location: label }
}

/** Door travel writes narration and must also commit the board/world arrival. */
export function commitHarborDoorArrivalInMemory(
  memory: Record<string, unknown>,
  destination: string,
): Record<string, unknown> {
  const resolved =
    resolveLocationId(destination) ??
    resolveLocationId(aliasLocationId(destination) ?? destination)
  if (!resolved) {
    const scene = isRecord(memory.scene) ? { ...memory.scene, where: destination } : { where: destination }
    return { ...memory, scene, location: destination }
  }
  return confirmMapArrivalInMemory(memory, resolved)
}

export interface ResolvedExploreArrival {
  verb: "travel" | "go_through"
  fromLocationId: string
  toLocationId?: string
  hotspotId?: string
  mode?: "walk" | "fast"
  scene?: ExploreScene
}

/** Map travel and door travel, including the radial door request the board sends. */
export function pendingArrivalFromExploreRequest(
  request: {
    action: { verb: string; source?: string; target?: { kind: string; id: string }; choiceId?: string }
    locationId: string
  },
  scene: ExploreScene,
): ResolvedExploreArrival | undefined {
  const target = request.action.target
  if (request.action.verb === "travel" && target?.kind === "location") {
    return {
      verb: "travel",
      fromLocationId: request.locationId,
      toLocationId: target.id,
      mode: request.action.choiceId === "fast" ? "fast" : "walk",
    }
  }
  if (!target?.id) return undefined
  const doorTravel = request.action.verb === "travel" && target.kind === "door"
  const goThrough = request.action.verb === "go_through"
  if (!doorTravel && !goThrough) return undefined
  const hotspot = scene.hotspots.find((row) => row.id === target.id || row.refId === target.id)
  const hotspotId = hotspot?.id ?? target.id
  if (!scene.exits.some((exit) => exit.hotspotId === hotspotId)) return undefined
  return {
    verb: "go_through",
    fromLocationId: request.locationId,
    hotspotId,
    scene,
  }
}

function currentTravelId(memory: Record<string, unknown>, fallback: string): LocationId {
  const world = isRecord(memory.world) ? memory.world : {}
  const raw =
    (typeof world.currentLocationId === "string" && world.currentLocationId) ||
    (typeof memory.location === "string" && memory.location) ||
    fallback
  return (resolveLocationId(raw) ?? raw) as LocationId
}

function commitTravelNow(
  memory: Record<string, unknown>,
  result: Extract<TravelResult, { ok: true }>,
): Record<string, unknown> {
  const applied = applyTravelToMemory(memory, { ...result, storyTurns: 0, skippedTravelEvent: true })
  return confirmMapArrivalInMemory(applied, result.to)
}

/**
 * Commit a validated map Travel or Go through as soon as the move resolves.
 * Narration happens afterwards, so a failed narrator cannot leave the hero behind.
 */
export function commitResolvedExploreArrival(
  memory: Record<string, unknown>,
  input: ResolvedExploreArrival,
): Record<string, unknown> {
  const from = currentTravelId(memory, input.fromLocationId)
  if (input.verb === "travel") {
    const to = (resolveLocationId(input.toLocationId) ?? input.toLocationId) as LocationId | undefined
    if (!to) return memory
    if (from === to || sameLocationId(from, to)) return confirmMapArrivalInMemory(memory, to)
    const state = readExploreTravelWorldState(memory, from)
    const result = resolveTravel({ from, to, mode: input.mode ?? "walk" }, state, memory)
    if (!result.ok) return memory
    return commitTravelNow(memory, result)
  }

  const exit = input.scene?.exits.find((row) => row.hotspotId === input.hotspotId)
  if (!exit) return memory
  if (exit.lockedUntil && !hasQuestFlag(memory, exit.lockedUntil)) return memory
  if (exit.hidden && exit.revealFlag && !hasQuestFlag(memory, exit.revealFlag)) return memory
  const to = (resolveLocationId(exit.to) ?? exit.to) as LocationId
  if (from === to || sameLocationId(from, to)) return confirmMapArrivalInMemory(memory, to)
  const state = readExploreTravelWorldState(memory, from)
  const walked = resolveTravel({ from, to, mode: "walk" }, state, memory)
  if (walked.ok) return commitTravelNow(memory, walked)
  try {
    return confirmMapArrivalInMemory(memory, to)
  } catch {
    return memory
  }
}

/** Resolve a plain solo door crossing without asking the narrator for a turn. */
export function plainDoorJourney(
  memory: Record<string, unknown>,
  arrival: ResolvedExploreArrival,
  playerLocation: string,
):
  | { ok: true; memory: Record<string, unknown>; to: string; narration: string }
  | { ok: false; reason: string } {
  const exit = arrival.scene?.exits.find((row) => row.hotspotId === arrival.hotspotId)
  if (arrival.verb !== "go_through" || !exit) return { ok: false, reason: "You cannot go that way." }
  const requested = (resolveLocationId(arrival.fromLocationId) ?? arrival.fromLocationId) as LocationId
  const current = currentTravelId(memory, playerLocation || arrival.fromLocationId)
  const same = (a: string, b: string) => a === b || sameLocationId(a, b) ||
    Boolean(resolveLocationId(a) && resolveLocationId(a) === resolveLocationId(b))
  const displayed = resolveExploreBoardLocationId(memory, playerLocation)
  if (!same(current, requested) && !(displayed && same(displayed, requested))) {
    return { ok: false, reason: "You are not there." }
  }
  if (exit.lockedUntil && !hasQuestFlag(memory, exit.lockedUntil)) {
    return { ok: false, reason: lockedTravelMessage(exit.to, exit.lockedUntil) }
  }
  if (exit.hidden && exit.revealFlag && !hasQuestFlag(memory, exit.revealFlag)) {
    return { ok: false, reason: "That way is not open yet." }
  }
  const to = (resolveLocationId(exit.to) ?? exit.to) as LocationId
  if (same(current, to)) return { ok: false, reason: "You are already there." }

  const graphStep = neighbors(current, memory).find((n) => same(n.to, to))
  if (graphStep?.exit.lockedUntil && !hasQuestFlag(memory, graphStep.exit.lockedUntil)) {
    return { ok: false, reason: lockedTravelMessage(to, graphStep.exit.lockedUntil) }
  }

  const next = commitResolvedExploreArrival(memory, arrival)
  const arrived = currentTravelId(next, current)
  if (!same(arrived, to)) return { ok: false, reason: "That way is not open yet." }
  const record = locationById(to)
  const label = record.stop ?? record.name
  const visible = placeLabel(label)
  return {
    ok: true,
    memory: next,
    to: label,
    narration: "You make your way to " + visible + " and look around.",
  }
}

/** A failed narration restores the turn snapshot, except a travel arrival already committed. */
export function preserveArrivalAfterNarrationFailure(
  snapshot: Record<string, unknown>,
  committed: Record<string, unknown>,
): Record<string, unknown> {
  const before = currentTravelId(snapshot, "")
  const after = currentTravelId(committed, "")
  if (!after || after === before || sameLocationId(before, after)) return snapshot
  const kept = confirmMapArrivalInMemory(snapshot, after)
  return {
    ...kept,
    ...(isRecord(committed.world) ? { world: committed.world } : {}),
    ...(isRecord(committed.explore) ? { explore: committed.explore } : {}),
    ...(committed.placeVisits !== undefined ? { placeVisits: committed.placeVisits } : {}),
    ...(committed.clock !== undefined ? { clock: committed.clock } : {}),
  }
}

export function edgeStoryTurnCost(from: LocationId, to: LocationId, memory: Record<string, unknown> | null): 0 | 1 {
  const dest = (resolveLocationId(to) ?? to) as LocationId
  const step = neighbors(from, memory).find((n) => n.to === dest || sameLocationId(n.to, dest))
  if (!step) return 1
  const turns = exitTravelTurns(from, step.exit)
  return turns > 0 ? 1 : 0
}

export function destinationCardCopy(nodeState: string, lockedReason?: string): string | null {
  if (nodeState === "rumored") return "Someone spoke of this place."
  if (nodeState === "locked" && lockedReason) return lockedReason.endsWith(".") ? lockedReason : "Not yet. " + lockedReason
  return null
}

export function mapAroundTitle(placeName: string): string {
  return `Around ${placeName}`
}

export function travelCostLabel(turns: number): string {
  if (turns <= 0) return "a short walk"
  if (turns === 1) return "a short walk"
  if (turns === 2) return "a longer road"
  return "a long road"
}