import type { TimeOfDay } from "@/lib/game/world-clock"
import { TIME_OF_DAY_ORDER } from "@/lib/game/world-clock"

export type CanonWorldV2 = {
  currentLocationId?: string
  currentRoomId?: string
  clock?: { day: number; time: TimeOfDay; turnCount?: number }
  deadNpcIds?: string[]
  bosses?: Record<string, { status?: string; phase?: 1 | 2 | 3 }>
}

export type CanonHeroineV2 = {
  appearanceSummary?: string
  wounds?: Array<{ label: string; severity?: string; healed?: boolean }>
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v)
}

function parseTimeOfDay(raw: unknown): TimeOfDay | undefined {
  if (typeof raw !== "string") return undefined
  return TIME_OF_DAY_ORDER.includes(raw as TimeOfDay) ? (raw as TimeOfDay) : undefined
}

export function readCanonWorldV2(memory: unknown): CanonWorldV2 {
  if (!isRecord(memory) || !isRecord(memory.world)) return {}
  const world = memory.world
  const clockRaw = world.clock
  let clock: CanonWorldV2["clock"]
  if (isRecord(clockRaw)) {
    const day = typeof clockRaw.day === "number" ? Math.floor(clockRaw.day) : undefined
    const time = parseTimeOfDay(clockRaw.time)
    const turnCount =
      typeof clockRaw.turnCount === "number" ? Math.floor(clockRaw.turnCount) : undefined
    if (day && time) clock = { day, time, turnCount }
  }
  const deadNpcIds = Array.isArray(world.deadNpcIds)
    ? world.deadNpcIds.filter((id): id is string => typeof id === "string")
    : undefined
  const currentLocationId =
    typeof world.currentLocationId === "string" ? world.currentLocationId : undefined
  const currentRoomId =
    typeof world.currentRoomId === "string" ? world.currentRoomId : undefined
  return { currentLocationId, currentRoomId, clock, deadNpcIds }
}

export function readCanonHeroineV2(memory: unknown): CanonHeroineV2 {
  if (!isRecord(memory) || !isRecord(memory.heroine)) return {}
  const heroine = memory.heroine
  const appearanceSummary =
    typeof heroine.appearanceSummary === "string" ? heroine.appearanceSummary : undefined
  const wounds = Array.isArray(heroine.wounds)
    ? heroine.wounds
        .filter(isRecord)
        .map((w) => ({
          label: typeof w.label === "string" ? w.label : "wound",
          severity: typeof w.severity === "string" ? w.severity : undefined,
          healed: w.healed === true,
        }))
    : undefined
  return { appearanceSummary, wounds }
}