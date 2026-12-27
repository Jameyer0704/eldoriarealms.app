import type { AmbientTimeOfDay } from "@/lib/world2d/ambient/overlays"

/** One full day in 8 real minutes so the slice shows tint changes without a long wait. */
export const WORLD_DAY_LENGTH_MS = 8 * 60 * 1000

export type WorldClockState = {
  elapsedMs: number
  hour: number
  timeOfDay: AmbientTimeOfDay
}

export function hourFromElapsed(elapsedMs: number, dayLengthMs = WORLD_DAY_LENGTH_MS): number {
  const wrapped = ((elapsedMs % dayLengthMs) + dayLengthMs) % dayLengthMs
  return (wrapped / dayLengthMs) * 24
}

export function timeOfDayFromHour(hour: number): AmbientTimeOfDay {
  const wrapped = ((hour % 24) + 24) % 24
  if (wrapped < 5 || wrapped >= 20) return "night"
  if (wrapped < 7) return "dawn"
  if (wrapped < 11) return "morning"
  if (wrapped < 17) return "afternoon"
  return "dusk"
}

export function createWorldClock(startHour = 14): {
  state: () => WorldClockState
  advance: (dtMs: number) => WorldClockState
  setHour: (hour: number) => WorldClockState
} {
  let elapsedMs = (startHour / 24) * WORLD_DAY_LENGTH_MS
  const snapshot = (): WorldClockState => {
    const hour = hourFromElapsed(elapsedMs)
    return { elapsedMs, hour, timeOfDay: timeOfDayFromHour(hour) }
  }
  return {
    state: snapshot,
    advance(dtMs: number) {
      elapsedMs += Math.max(0, dtMs)
      return snapshot()
    },
    setHour(hour: number) {
      elapsedMs = (((hour % 24) + 24) % 24) / 24 * WORLD_DAY_LENGTH_MS
      return snapshot()
    },
  }
}
