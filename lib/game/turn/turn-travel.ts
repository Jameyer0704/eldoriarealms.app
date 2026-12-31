import { locationById, resolveLocationId, type LocationId } from "@/lib/game/locations"
import { sameLocationId } from "@/lib/game/location-id"
import {
  commitResolvedExploreArrival,
  type ResolvedExploreArrival,
} from "@/lib/game/explore/travel-resolve"
import { readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"
import { lockedTravelMessage } from "@/lib/game/explore/travel-lock-message"
import { neighbors } from "@/lib/game/explore/travel-graph"
import { hasQuestFlag } from "@/lib/game/location-presence"
import { projectHarborOpeningView } from "@/lib/game/play/harbor-opening-view"
import type { StoryMemory } from "@/lib/game/story-memory"
import { readWorldClock, type TimeOfDay } from "@/lib/game/world-clock"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { resolveTypedTravelDestination } from "@/lib/game/turn/turn-intent"

export interface AtmosphereCommit {
  timeOfDay: TimeOfDay
  weather: string
  lighting: string
}

const LOCATION_WEATHER: Record<string, string> = {
  loc_maren_manor: "rain",
  loc_harbor_docks: "salt wind",
  loc_tide_observatory: "clear",
  loc_lantern_lark: "dry indoor warmth",
  loc_salt_archive: "still indoor air",
  loc_moon_garden: "cool night air",
}

export function lightingForTime(time: TimeOfDay): string {
  if (time === "night") return "night"
  if (time === "dusk" || time === "dawn") return "dusk"
  return "day"
}

export function weatherForLocation(locationId: string, time: TimeOfDay, memory: Record<string, unknown>): string {
  const resolved = resolveLocationId(locationId) ?? locationId
  if (resolved === "loc_maren_manor") {
    const progress = readQuestProgress(memory).find((row) =>
      ["q_harbor_names_that_fade", "q_names_that_fade", "q-harbor-names-that-fade"].includes(row.questId),
    )
    if (!progress || progress.currentStepIds.includes("trace_buyer") || progress.doneStepIds.includes("trace_buyer")) {
      return "rain"
    }
  }
  if (LOCATION_WEATHER[resolved]) return LOCATION_WEATHER[resolved]!
  if (time === "night") return "clear night"
  if (time === "dusk") return "dusk haze"
  return "fair"
}

/** Keep lighting and weather on the save aligned with the world clock and authored place. */
export function commitAtmosphere(
  memory: Record<string, unknown>,
  locationId: string,
): { memory: Record<string, unknown>; atmosphere: AtmosphereCommit } {
  const opening =
    memory.tideglass && typeof memory.scene === "object"
      ? projectHarborOpeningView(memory as unknown as StoryMemory, locationId)
      : null
  const clock = readWorldClock((opening ?? memory) as Record<string, unknown>)
  let time = clock.time
  const resolved = resolveLocationId(locationId) ?? locationId
  const weather = weatherForLocation(resolved, time, memory)
  if (resolved === "loc_maren_manor" && weather === "rain" && (time === "afternoon" || time === "morning" || time === "dawn")) {
    time = "night"
  }
  const scene = memory.scene && typeof memory.scene === "object" && !Array.isArray(memory.scene)
    ? { ...(memory.scene as Record<string, unknown>) }
    : {}
  scene.timeOfDay = time
  const next = {
    ...memory,
    clock: { day: clock.day, time },
    scene,
    weather,
    lighting: lightingForTime(time),
  }
  return {
    memory: next,
    atmosphere: { timeOfDay: time, weather, lighting: lightingForTime(time) },
  }
}

export function travelRefusal(
  memory: Record<string, unknown>,
  fromLocation: string,
  toLocationId: string,
): string | undefined {
  const from = (resolveLocationId(fromLocation) ?? fromLocation) as LocationId
  const to = (resolveLocationId(toLocationId) ?? toLocationId) as LocationId
  if (!from || !to || from === to || sameLocationId(from, to)) return undefined
  const step = neighbors(from, memory).find((n) => n.to === to || sameLocationId(n.to, to))
  if (step?.exit.lockedUntil && !hasQuestFlag(memory, step.exit.lockedUntil)) {
    return lockedTravelMessage(to, step.exit.lockedUntil)
  }
  const state = readExploreTravelWorldState(memory, from)
  const walked = resolveTravel({ from, to, mode: "walk" }, state, memory)
  if (!walked.ok) return walked.refused
  return undefined
}

export function commitTypedOrMapTravel(
  memory: Record<string, unknown>,
  arrival: ResolvedExploreArrival,
): Record<string, unknown> {
  return commitResolvedExploreArrival(memory, arrival)
}

export function typedTravelArrival(
  action: string,
  currentLocation: string,
  sessionLocationId: string,
): ResolvedExploreArrival | undefined {
  const dest = resolveTypedTravelDestination(action, currentLocation)
  if (!dest) return undefined
  return {
    verb: "travel",
    fromLocationId: sessionLocationId,
    toLocationId: dest.id,
    mode: "walk",
  }
}

export function locationLabelFor(locationId: string, fallback: string): string {
  const resolved = resolveLocationId(locationId)
  if (!resolved) return fallback
  const record = locationById(resolved)
  return record.stop ?? record.name
}
