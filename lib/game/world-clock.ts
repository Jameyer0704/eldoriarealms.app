export type TimeOfDay = "dawn" | "morning" | "afternoon" | "dusk" | "night"

export interface WorldClock {
  day: number
  time: TimeOfDay
}

export const TIME_OF_DAY_ORDER: readonly TimeOfDay[] = [
  "dawn",
  "morning",
  "afternoon",
  "dusk",
  "night",
] as const

const TIME_LABELS: Record<TimeOfDay, string> = {
  dawn: "Dawn",
  morning: "Morning",
  afternoon: "Afternoon",
  dusk: "Dusk",
  night: "Night",
}

export function timeLabel(time: TimeOfDay): string {
  return TIME_LABELS[time]
}

/** Map free-text scene time to the five authored buckets. */
export function mapSceneTimeOfDay(raw: string | undefined | null): TimeOfDay {
  const text = (raw ?? "").trim().toLowerCase()
  if (!text) return "dusk"
  if (text === "evening" || /\bevening\b/.test(text)) return "dusk"
  if (text === "midnight" || /\bmidnight\b/.test(text)) return "night"
  if (text.includes("dawn") || text.includes("sunrise")) return "dawn"
  if (text.includes("morning")) return "morning"
  if (text.includes("afternoon") || text.includes("noon")) return "afternoon"
  if (text.includes("dusk") || text.includes("sunset")) return "dusk"
  if (text.includes("night")) return "night"
  return "dusk"
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function parseClockValue(raw: unknown): WorldClock | null {
  if (!isRecord(raw)) return null
  const day = typeof raw.day === "number" && raw.day >= 1 ? Math.floor(raw.day) : null
  const time = raw.time
  if (day === null || typeof time !== "string") return null
  if (!TIME_OF_DAY_ORDER.includes(time as TimeOfDay)) return null
  return { day, time: time as TimeOfDay }
}

export function defaultWorldClock(sceneTimeOfDay?: string | null): WorldClock {
  return { day: 1, time: mapSceneTimeOfDay(sceneTimeOfDay) }
}

/** Read `story_memory.clock` without requiring Stream D's parsed StoryMemory type. */
export function readWorldClock(memory: Record<string, unknown> | null | undefined): WorldClock {
  const parsed = parseClockValue(memory?.clock)
  if (parsed) return parsed
  const scene =
    memory && isRecord(memory.scene) && typeof memory.scene.timeOfDay === "string"
      ? memory.scene.timeOfDay
      : undefined
  return defaultWorldClock(scene)
}

export function writeWorldClock(
  memory: Record<string, unknown>,
  clock: WorldClock,
): Record<string, unknown> {
  return { ...memory, clock: { day: clock.day, time: clock.time } }
}

export function advanceClock(clock: WorldClock): WorldClock {
  const idx = TIME_OF_DAY_ORDER.indexOf(clock.time)
  if (idx < 0 || idx >= TIME_OF_DAY_ORDER.length - 1) {
    return { day: clock.day + 1, time: "dawn" }
  }
  return { day: clock.day, time: TIME_OF_DAY_ORDER[idx + 1]! }
}

export function nextTimeLabel(clock: WorldClock): string {
  return timeLabel(advanceClock(clock).time)
}

export const TURNS_PER_CLOCK_STEP = 3

export function shouldAdvanceClockOnTurn(playerTurnsSinceAdvance: number): boolean {
  return playerTurnsSinceAdvance > 0 && playerTurnsSinceAdvance % TURNS_PER_CLOCK_STEP === 0
}

export function clockAfterPlayerTurns(
  clock: WorldClock,
  playerTurnCount: number,
  lastAdvanceTurn = 0,
): WorldClock {
  let current = clock
  const steps = Math.floor((playerTurnCount - lastAdvanceTurn) / TURNS_PER_CLOCK_STEP)
  for (let i = 0; i < steps; i++) current = advanceClock(current)
  return current
}