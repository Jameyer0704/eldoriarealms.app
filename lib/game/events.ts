import type { GameEvent } from "@/lib/types"

/** Message shape persisted for a local player's action. */
export function formatPlayerActionMessage(characterName: string | null | undefined, action: string): string {
  return `**${characterName || "You"}:** ${action}`
}

/** True when the server already has this player's optimistic echo. */
export function hasPersistedPlayerAction(
  events: GameEvent[],
  playerId: string,
  action: string,
  characterName: string | null | undefined,
): boolean {
  const expected = formatPlayerActionMessage(characterName, action)
  return events.some(
    (event) =>
      event.event_type === "player_action" && event.player_id === playerId && event.message === expected,
  )
}

export function countNarrationEvents(events: { event_type: string }[]): number {
  return events.filter((event) => event.event_type === "narration").length
}

/** Clear streamed DM text once the saved narration lands in the event log. */
export function shouldClearStreamedNarration(
  narrationBaseline: number | null,
  events: { event_type: string }[],
): boolean {
  return narrationBaseline != null && countNarrationEvents(events) > narrationBaseline
}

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

