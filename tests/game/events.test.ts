import { describe, expect, it } from "vitest"
import {
  formatPlayerActionMessage,
  hasPersistedPlayerAction,
  latestEventCursor,
  mergeEventsById,
  shouldClearStreamedNarration,
} from "@/lib/game/events"
import type { GameEvent } from "@/lib/types"

function event(id: string, createdAt: string, message = id): GameEvent {
  return {
    id,
    session_id: "session",
    event_type: "system",
    message,
    player_id: null,
    created_at: createdAt,
  }
}

describe("event cursor helpers", () => {
  it("merges events by id and sorts by creation time", () => {
    const merged = mergeEventsById(
      [event("2", "2026-05-12T10:00:02.000Z")],
      [event("1", "2026-05-12T10:00:01.000Z"), event("2", "2026-05-12T10:00:02.000Z", "updated")],
    )

    expect(merged.map((item) => item.id)).toEqual(["1", "2"])
    expect(merged[1].message).toBe("updated")
  })

  it("returns the newest event timestamp as a cursor", () => {
    expect(latestEventCursor([])).toBeNull()
    expect(latestEventCursor([event("1", "2026-05-12T10:00:01.000Z")])).toBe("2026-05-12T10:00:01.000Z")
  })

  it("drops the optimistic player echo once the persisted action exists", () => {
    const action = "I open the tavern door."
    const saved: GameEvent = {
      ...event("p1", "2026-05-12T10:00:01.000Z", formatPlayerActionMessage("Aldric", action)),
      event_type: "player_action",
      player_id: "player-1",
    }

    expect(hasPersistedPlayerAction([], "player-1", action, "Aldric")).toBe(false)
    expect(hasPersistedPlayerAction([saved], "player-1", action, "Aldric")).toBe(true)
  })

  it("clears streamed narration when a new narration event is saved", () => {
    const feed = [
      { event_type: "narration" },
      { event_type: "player_action" },
    ]
    expect(shouldClearStreamedNarration(1, feed)).toBe(false)
    expect(shouldClearStreamedNarration(1, [...feed, { event_type: "narration" }])).toBe(true)
  })
})

