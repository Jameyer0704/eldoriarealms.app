import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory, compactMemoryForPrompt, pushRecentOpener } from "@/lib/game/story-memory"
import {
  fallbackRewindEventIds,
  memoryWithoutTurnSnapshot,
  rewindEventIds,
  sanitizeTurnSnapshot,
  rewindAlreadySpent,
  markRewindSpent,
  nestTurnSnapshot,
} from "@/lib/game/turn-snapshot"

const events = [
  { id: "open", event_type: "narration", created_at: "2026-01-01T00:00:00.000Z" },
  { id: "act", event_type: "player_action", created_at: "2026-01-01T00:01:00.000Z" },
  { id: "dm", event_type: "narration", created_at: "2026-01-01T00:01:02.000Z" },
  { id: "roll", event_type: "dice_roll", created_at: "2026-01-01T00:01:03.000Z" },
  { id: "report", event_type: "moderation_report", created_at: "2026-01-01T00:01:04.000Z" },
]

describe("turn snapshot selection", () => {
  it("drops events after the prior id and keeps reports and the opener", () => {
    expect(rewindEventIds(events, "open")).toEqual({ ok: true, ids: ["act", "dm", "roll"] })
  })

  it("refuses a missing prior id", () => {
    expect(rewindEventIds(events, "gone")).toEqual({ ok: false, code: "STALE" })
  })

  it("refuses a log with no player action", () => {
    expect(fallbackRewindEventIds([events[0]])).toEqual({ ok: false, code: "NO_TURN" })
  })

  it("fallback takes the last player action and later rows, not the opener", () => {
    expect(fallbackRewindEventIds(events)).toEqual({ ok: true, ids: ["act", "dm", "roll"] })
  })

  it("strips the snapshot before it can re-enter the prompt or nest", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    base.facts = ["visible fact"]
    const nested = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    nested.facts = ["PRIOR_SECRET_MARKER"]
    base.lastTurn = {
      capturedAt: "2026-01-01T00:00:00.000Z",
      priorEventId: "open",
      memory: nested,
      player: {
        hit_points: 8,
        max_hit_points: 10,
        experience_points: 0,
        level: 1,
        gold: 0,
        location: "Rivervale",
        spell_slots: {},
        spell_slots_max: {},
        conditions: ['__char_meta:{"pronouns":"she/her"}'],
        is_dying: false,
        death_save_successes: 0,
        death_save_failures: 0,
        inventoryIds: [],
      },
    }
    expect(compactMemoryForPrompt(base)).not.toContain("PRIOR_SECRET_MARKER")
    expect(compactMemoryForPrompt(base)).toContain("visible fact")
    const stripped = memoryWithoutTurnSnapshot(base)
    expect(stripped.lastTurn).toBeUndefined()
    const pushed = pushRecentOpener(base, "The door opens.")
    expect(pushed.lastTurn?.priorEventId).toBe("open")
    const parsed = parseStoryMemory({ ...base, lastTurn: { nope: true } })
    expect(parsed?.lastTurn).toBeUndefined()
    const kept = parseStoryMemory(base)
    expect(kept?.lastTurn?.priorEventId).toBe("open")
    expect(sanitizeTurnSnapshot({ capturedAt: 1 })).toBeUndefined()
  })

  it("marks a rewind as spent and a new snapshot clears that mark", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    expect(rewindAlreadySpent(base)).toBe(false)
    const spent = markRewindSpent(base)
    expect(rewindAlreadySpent(spent)).toBe(true)
    expect(spent.lastTurn).toBeUndefined()
    const nested = nestTurnSnapshot(spent, {
      capturedAt: "2026-01-02T00:00:00.000Z",
      priorEventId: "open",
      memory: base,
      player: {
        hit_points: 10,
        max_hit_points: 10,
        experience_points: 0,
        level: 1,
        gold: 0,
        location: "Rivervale",
        spell_slots: {},
        spell_slots_max: {},
        conditions: [],
        is_dying: false,
        death_save_successes: 0,
        death_save_failures: 0,
        inventoryIds: [],
      },
    })
    expect(rewindAlreadySpent(nested)).toBe(false)
    expect(nested.lastTurn?.priorEventId).toBe("open")
  })
})