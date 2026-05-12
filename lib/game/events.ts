import type { GameEvent } from "@/lib/types"

export function mergeEventsById(existing: GameEvent[], incoming: GameEvent[]): GameEvent[] {
  const byId = new Map<string, GameEvent>()

  for (const event of existing) byId.set(event.id, event)
  for (const event of incoming) byId.set(event.id, event)

  return Array.from(byId.values()).sort(
    (left, right) => new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
  )
}

export function latestEventCursor(events: GameEvent[]): string | null {
  return events.length ? events[events.length - 1].created_at : null
}

