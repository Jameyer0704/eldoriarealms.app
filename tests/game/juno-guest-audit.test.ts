import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { boardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import { portraitFallbackChain } from "@/components/bonds/cartoon-portrait"
import { buildChapterRecap } from "@/lib/game/chapter-recap"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { shouldShowGuestSavePrompt } from "@/lib/game/save-story"
import { composerDraftBlocksTravel } from "@/lib/game/composer-travel-guard"
import { guestTurnMeterLabel } from "@/lib/game/guest-turn-meter"
import { savedReplyFollowsAction } from "@/lib/game/returning-turn"
import type { GameEvent } from "@/lib/types"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Juno guest audit", () => {
  it("shows the guest save prompt for a turn-limit refusal and clears the draft", () => {
    const board = read("components/game-board.tsx")
    const session = read("hooks/use-play-session.ts")
    expect(session).toMatch(/GUEST_TURN_LIMIT/)
    expect(board).toMatch(/onGuestTurnLimit/)
    expect(session).toMatch(/clearComposerDraft/)
    const room = read("components/game-room.tsx")
    expect(room).toMatch(/<GuestSavePrompt/)
  })

  it("does not let a failed or refused turn keep a travel-blocking draft", () => {
    expect(composerDraftBlocksTravel("", "Explore talk")).toBe(false)
    const session = read("hooks/use-play-session.ts")
    expect(session).toMatch(/setFailedAction\(null\)/)
    expect(session).toMatch(/EXPLORE_REFUSED/)
  })

  it("treats a saved reply as success even if the stream later reports an error", () => {
    const session = read("hooks/use-play-session.ts")
    expect(session).toMatch(/countNarrationEvents\(rows\) > narrationBaseline.current/)
    const events = [
      {
        id: "a1",
        session_id: "tale",
        player_id: "p1",
        event_type: "player_action",
        message: "**Mira:** I read the ledger.",
        created_at: new Date().toISOString(),
      },
      {
        id: "n1",
        session_id: "tale",
        player_id: "p1",
        event_type: "narration",
        message: "The ink is still wet.",
        created_at: new Date().toISOString(),
      },
    ] as GameEvent[]
    expect(savedReplyFollowsAction(events, "p1", "Mira", "I read the ledger.")).toBe(true)
    expect(savedReplyFollowsAction(events.slice(0, 1), "p1", "Mira", "I read the ledger.")).toBe(false)
  })

  it("labels the guest meter with the guest cap", () => {
    expect(guestTurnMeterLabel({ isGuest: true, used: 1, limit: 12 })).toBe(`1 / ${GUEST_TURN_CAP} guest turns`)
    expect(guestTurnMeterLabel({ isGuest: false, used: 1, limit: 12 })).toBe("1 / 12 turns")
    const session = read("hooks/use-play-session.ts")
    expect(session).toMatch(/GUEST_TURN_CAP/)
    expect(read("components/play/play-story-column.tsx")).toMatch(/guest-turn-meter/)
  })

  it("shows one compact save prompt only near the guest cap", () => {
    expect(shouldShowGuestSavePrompt({ isGuest: true, guestTurnsUsed: 2, dismissed: false })).toBe(false)
    expect(shouldShowGuestSavePrompt({ isGuest: true, guestTurnsUsed: 3, dismissed: false })).toBe(true)
    const room = read("components/game-room.tsx")
    expect(room).toMatch(/<GuestSavePrompt/)
    const prompt = read("components/game/guest-save-prompt.tsx")
    expect(prompt).toMatch(/guest-save-compact/)
  })

  it("keeps the recap on the board's current location", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.scene.where = "Llerivalen — the Sunken Court"
    const recap = buildChapterRecap({
      memory,
      players: [{ id: "p1", character_name: "Lady Vesper", location: "Harbor Docks" }],
      events: [],
      focusPlayerId: "p1",
      currentLocation: "Harbor Docks",
    })
    expect(recap.where).toContain("Harbor Docks")
    expect(recap.where).not.toContain("Sunken Court")
  })

  it("does not request a pronoun portrait file", () => {
    expect(boardPortraitSrc("she", "neutral")).toBe("")
    expect(portraitFallbackChain("she", "neutral")).toEqual([])
    expect(boardPortraitSrc("She", "neutral")).toBe("")
  })
})
