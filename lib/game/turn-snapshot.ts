import type { StoryMemory } from "@/lib/game/story-memory"

export interface PlayerSheetSnapshot {
  hit_points: number
  max_hit_points: number
  experience_points: number
  level: number
  gold: number
  location: string | null
  spell_slots: Record<string, number>
  spell_slots_max: Record<string, number>
  conditions: string[]
  is_dying: boolean
  death_save_successes: number
  death_save_failures: number
  inventoryIds: string[]
}

export interface TurnSnapshot {
  capturedAt: string
  priorEventId: string | null
  memory: StoryMemory
  player: PlayerSheetSnapshot
}

type GameEventRow = { id: string; event_type: string; created_at: string }

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null
}

export function memoryWithoutTurnSnapshot(memory: StoryMemory): StoryMemory {
  if (!("lastTurn" in memory) || memory.lastTurn === undefined) return memory
  const { lastTurn: _drop, ...rest } = memory
  return rest as StoryMemory
}

/** Set after a rewind so a second call cannot delete an older exchange. */
export function rewindAlreadySpent(raw: unknown): boolean {
  return !!raw && typeof raw === "object" && (raw as { rewindSpent?: unknown }).rewindSpent === true
}

export function markRewindSpent(memory: StoryMemory): StoryMemory & { rewindSpent: true } {
  const { rewindSpent: _prev, ...rest } = memoryWithoutTurnSnapshot(memory) as StoryMemory & {
    rewindSpent?: unknown
  }
  return { ...rest, rewindSpent: true }
}

export function sanitizeTurnSnapshot(raw: unknown): TurnSnapshot | undefined {
  if (!isRecord(raw)) return undefined
  if (typeof raw.capturedAt !== "string") return undefined
  if (raw.priorEventId !== null && typeof raw.priorEventId !== "string") return undefined
  if (!isRecord(raw.memory)) return undefined
  if (!isRecord(raw.player)) return undefined
  const p = raw.player
  if (typeof p.hit_points !== "number" || !Number.isFinite(p.hit_points)) return undefined
  if (typeof p.max_hit_points !== "number" || !Number.isFinite(p.max_hit_points)) return undefined
  if (typeof p.level !== "number" || !Number.isFinite(p.level)) return undefined
  if (typeof p.gold !== "number" || !Number.isFinite(p.gold)) return undefined
  if (typeof p.is_dying !== "boolean") return undefined
  if (!Array.isArray(p.conditions)) return undefined
  if (!Array.isArray(p.inventoryIds)) return undefined
  if (p.location !== null && typeof p.location !== "string") return undefined

  const spell_slots = isRecord(p.spell_slots)
    ? (p.spell_slots as Record<string, number>)
    : {}
  const spell_slots_max = isRecord(p.spell_slots_max)
    ? (p.spell_slots_max as Record<string, number>)
    : {}

  return {
    capturedAt: raw.capturedAt,
    priorEventId: raw.priorEventId as string | null,
    memory: raw.memory as unknown as StoryMemory,
    player: {
      hit_points: p.hit_points,
      max_hit_points: p.max_hit_points,
      experience_points: typeof p.experience_points === "number" ? p.experience_points : 0,
      level: p.level,
      gold: p.gold,
      location: p.location as string | null,
      spell_slots,
      spell_slots_max,
      conditions: p.conditions.filter((c) => typeof c === "string"),
      is_dying: p.is_dying,
      death_save_successes: typeof p.death_save_successes === "number" ? p.death_save_successes : 0,
      death_save_failures: typeof p.death_save_failures === "number" ? p.death_save_failures : 0,
      inventoryIds: p.inventoryIds.filter((id) => typeof id === "string"),
    },
  }
}

export function nestTurnSnapshot(
  current: StoryMemory,
  snapshot: Omit<TurnSnapshot, "memory"> & { memory: StoryMemory },
): StoryMemory {
  const { rewindSpent: _spent, ...rest } = memoryWithoutTurnSnapshot(current) as StoryMemory & {
    rewindSpent?: unknown
  }
  return {
    ...rest,
    lastTurn: {
      ...snapshot,
      memory: memoryWithoutTurnSnapshot(snapshot.memory),
    },
  }
}

function tailAfterPrior(events: GameEventRow[], priorEventId: string | null): GameEventRow[] {
  if (priorEventId === null) {
    return events.filter((e) => e.event_type !== "moderation_report")
  }
  const idx = events.findIndex((e) => e.id === priorEventId)
  if (idx < 0) return []
  return events.slice(idx + 1).filter((e) => e.event_type !== "moderation_report")
}

export function rewindEventIds(
  events: GameEventRow[],
  priorEventId: string | null,
): { ok: true; ids: string[] } | { ok: false; code: "NO_TURN" | "STALE" } {
  if (priorEventId !== null) {
    const idx = events.findIndex((e) => e.id === priorEventId)
    if (idx < 0) return { ok: false, code: "STALE" }
    const tail = tailAfterPrior(events, priorEventId)
    if (!tail.some((e) => e.event_type === "player_action")) return { ok: false, code: "NO_TURN" }
    return { ok: true, ids: tail.map((e) => e.id) }
  }

  if (!events.some((e) => e.event_type === "player_action")) return { ok: false, code: "NO_TURN" }
  return {
    ok: true,
    ids: events.filter((e) => e.event_type !== "moderation_report").map((e) => e.id),
  }
}

export function fallbackRewindEventIds(
  events: GameEventRow[],
): { ok: true; ids: string[] } | { ok: false; code: "NO_TURN" } {
  let lastIdx = -1
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].event_type === "player_action") {
      lastIdx = i
      break
    }
  }
  if (lastIdx < 0) return { ok: false, code: "NO_TURN" }
  const slice = events
    .slice(lastIdx)
    .filter((e) => e.event_type !== "moderation_report")
  return { ok: true, ids: slice.map((e) => e.id) }
}