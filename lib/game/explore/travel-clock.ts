import {
  advanceClock,
  TURNS_PER_CLOCK_STEP,
  type WorldClock,
} from "@/lib/game/world-clock"
import type { TravelTurnCost } from "@/lib/game/explore/travel-types"
import { extraTravelTurnsForDeparture } from "@/lib/world/regions/time-of-day"
import type { RegionId } from "@/lib/world/regions/types"
import type { TimeOfDay } from "@/lib/game/world-clock"

export function applyTravelClockTurns(input: {
  clock: WorldClock
  travelTicks: number
  turns: number
  departingRegionId?: RegionId
}): { clock: WorldClock; travelTicks: number } {
  let { clock, travelTicks } = input
  let remaining = Math.max(0, Math.floor(input.turns))
  if (input.departingRegionId) {
    remaining += extraTravelTurnsForDeparture(input.departingRegionId, clock.time)
  }
  for (let i = 0; i < remaining; i += 1) {
    travelTicks += 1
    if (travelTicks % TURNS_PER_CLOCK_STEP === 0) {
      clock = advanceClock(clock)
    }
  }
  return { clock, travelTicks }
}

export function sumEdgeTravelTurns(costs: TravelTurnCost[]): number {
  let total = 0
  for (const n of costs) total += n
  return total
}

export function formatTimePassage(clock: WorldClock, next: WorldClock): string {
  if (clock.day !== next.day) return `Dawn, day ${next.day}`
  if (clock.time !== next.time) {
    const labels: Record<TimeOfDay, string> = {
      dawn: "Dawn",
      morning: "Morning",
      afternoon: "Afternoon",
      dusk: "Dusk",
      night: "Night",
    }
    return labels[next.time]
  }
  return "A little while"
}