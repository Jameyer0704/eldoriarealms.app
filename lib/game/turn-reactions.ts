import type { StoryMemory } from "@/lib/game/story-memory"

export const TURN_REACTION_KEYS = ["favorite", "plot_twist", "hilarious", "chills"] as const
export type TurnReactionKey = (typeof TURN_REACTION_KEYS)[number]
export type TurnReactions = Record<string, TurnReactionKey>
export const TURN_REACTION_CAP = 100
export const TURN_REACTION_LABELS: Record<TurnReactionKey, string> = {
  favorite: "Favorite",
  plot_twist: "Plot twist",
  hilarious: "Hilarious",
  chills: "Chills",
}

const EVENT_ID = /^[0-9a-f-]{36}$/i
const KEYS = new Set<string>(TURN_REACTION_KEYS)

export function isTurnReactionKey(value: unknown): value is TurnReactionKey {
  return typeof value === "string" && KEYS.has(value)
}

export function parseTurnReactions(raw: unknown): TurnReactions | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined
  const out: TurnReactions = {}
  for (const [id, key] of Object.entries(raw)) {
    if (!EVENT_ID.test(id) || !isTurnReactionKey(key) || out[id]) continue
    out[id] = key
    if (Object.keys(out).length >= TURN_REACTION_CAP) break
  }
  return Object.keys(out).length > 0 ? out : undefined
}

export function reactionIds(reactions: TurnReactions | undefined): string[] {
  return reactions ? Object.keys(reactions) : []
}

export function toggleTurnReaction(
  current: TurnReactions | undefined,
  eventId: string,
  key: TurnReactionKey,
): { reactions: TurnReactions | undefined; active: TurnReactionKey | null; code?: "FULL" | "INVALID" } {
  if (!EVENT_ID.test(eventId) || !isTurnReactionKey(key)) {
    return { reactions: current, active: current?.[eventId] ?? null, code: "INVALID" }
  }
  const map: TurnReactions = { ...(current ?? {}) }
  if (map[eventId] === key) {
    delete map[eventId]
    return { reactions: Object.keys(map).length > 0 ? map : undefined, active: null }
  }
  if (!map[eventId] && Object.keys(map).length >= TURN_REACTION_CAP) {
    return { reactions: current, active: null, code: "FULL" }
  }
  map[eventId] = key
  return { reactions: map, active: key }
}

export function applyFreshTurnReactions(memory: StoryMemory, raw: unknown): StoryMemory {
  const parsed = parseTurnReactions(raw)
  if (parsed) return { ...memory, turnReactions: parsed }
  if (!memory.turnReactions) return memory
  const { turnReactions: _drop, ...rest } = memory
  return rest
}

export function omitTurnReactionsFromMemory(
  raw: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw
  const next: Record<string, unknown> = { ...raw }
  delete next.turnReactions
  const lastTurn = next.lastTurn
  if (lastTurn && typeof lastTurn === "object" && !Array.isArray(lastTurn)) {
    const turn: Record<string, unknown> = { ...(lastTurn as Record<string, unknown>) }
    const nested = turn.memory
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const memory: Record<string, unknown> = { ...(nested as Record<string, unknown>) }
      delete memory.turnReactions
      turn.memory = memory
    }
    next.lastTurn = turn
  }
  return next
}