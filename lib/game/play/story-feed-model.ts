import { decodeNarrationMessage, playableNarration } from "@/lib/game/dm-choices"
import { countPlayerActions } from "@/lib/game/save-story"
import { sanitizePlayerAction, sanitizeStoryText } from "@/components/story/sanitize-story"
import type { StoryFeedEntry, StoryRoll, StorySpeaker } from "@/components/story/types"
import type { DiceRoll, GameEvent } from "@/lib/types"

const PLAYER_PREFIX = /^\*\*[^*]{1,80}?(?::\*\*|\*\*:)\s*/

export function playerActionText(message: string): string {
  return sanitizePlayerAction(message.replace(PLAYER_PREFIX, ""))
}

export function storyEntriesFromEvents(
  events: GameEvent[],
  optimisticAction?: string | null,
): StoryFeedEntry[] {
  const entries: StoryFeedEntry[] = []
  for (const event of events) {
    if (event.event_type === "player_action") {
      const text = playerActionText(event.message)
      if (text) entries.push({ kind: "player", id: event.id, text })
      continue
    }
    if (event.event_type !== "narration" && event.event_type !== "combat") continue
    const playable = playableNarration(event.message)
    const text = sanitizeStoryText(playable.narration)
    const roll = rollFromEvent(event)
    if (!text && !roll) continue
    entries.push({
      kind: "narration",
      id: event.id,
      text,
      speaker: speakerFromNarration(text),
      roll,
    })
  }
  if (optimisticAction?.trim()) {
    entries.push({
      kind: "player",
      id: "optimistic-pending",
      text: sanitizePlayerAction(optimisticAction),
    })
  }
  return entries
}

export function latestPlayableChoices(events: GameEvent[]): string[] {
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const row = events[i]
    if (row.event_type === "narration") {
      return playableNarration(row.message).choices
    }
    if (row.event_type === "combat") continue
    if (row.event_type === "player_action" || row.event_type === "dice_roll") {
      return []
    }
  }
  return []
}

export function sessionTurnCount(events: { event_type: string }[]): number {
  return countPlayerActions(events)
}

export function openingNarrationReady(events: GameEvent[]): boolean {
  return events.some(
    (event) =>
      event.event_type === "narration" &&
      decodeNarrationMessage(event.message).narration.trim().length > 0,
  )
}

function speakerFromNarration(text: string): StorySpeaker | null {
  const match = text.match(/^([A-Z][\p{L}'’-]+(?:\s+[A-Z][\p{L}'’-]+)?)\s*[:“"]/u)
  if (!match?.[1]) return null
  return { name: match[1] }
}

function rollFromEvent(event: GameEvent): StoryRoll | null {
  const data = event.dice_data as DiceRoll | null
  if (!data || !Array.isArray(data.results) || data.results.length === 0) return null
  const natural = data.results[0] ?? data.total
  return {
    natural,
    modifier: data.modifier ?? 0,
    total: data.total,
    dc: data.dc ?? null,
    skill: data.purpose ?? null,
    outcome: data.success == null ? "open" : data.success ? "success" : "fail",
  }
}
