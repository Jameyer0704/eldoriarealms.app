// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { ensurePlayableChoices, playableNarration } from "@/lib/game/dm-choices"
import { isTransportTurnFailure } from "@/lib/game/composer-draft"
import { arrivalAt, portForLocation } from "@/lib/game/arrival"
import { readOpeningChoices } from "@/lib/game/opening-choice-source"
import { portOpenings } from "@/lib/game/port-openings"
import { shouldOpenStoryOnLoad } from "@/lib/game/save-story"
import { splitPlayerActionMessage } from "@/lib/game/player-action-line"
import { StoryBeatView } from "@/components/story-text/story-beat-view"
import { NarrationPanel } from "@/components/hud/narration-panel"
import type { GameEvent } from "@/lib/types"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

const LONG_BEAT =
  "The brass handle is cold and rough with salt corrosion. ".repeat(8).trim() +
  " Orren waits beside the lens and asks whether the bell should ring."

describe("Wren design review", () => {
  it("opens Story on new games and reloads", () => {
    expect(shouldOpenStoryOnLoad()).toBe(true)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/const \[reading, setReading\] = useState\(true\)/)
    expect(board).toMatch(/shouldOpenStoryOnLoad/)
    expect(board).not.toMatch(/const \[reading, setReading\] = useState\(false\)/)
  })

  it("keeps 2–4 scene choices above the composer after a non-roll beat", () => {
    const board = read("components/game-board.tsx")
    const tray = board.indexOf('id="move-options"')
    const buttons = board.indexOf("{(!journey || journey === currentLocation) && actionButtons}")
    expect(buttons).toBeGreaterThan(-1)
    expect(tray).toBeGreaterThan(buttons)
    expect(board).toMatch(/ensurePlayableChoices/)
    const css = read("components/game/play.module.css")
    expect(css).toMatch(/\.composer:has\(\.moves\)/)
    expect(css).toMatch(/\.worldShell:has\(\.narrationSheetOpen\)/)
    expect(board).not.toMatch(/space-y-2 pb-16/)
    const padded = ensurePlayableChoices(["Ask the fare"], {
      narration: "Orren Vale waits beside the lens.",
    })
    expect(padded.length).toBeGreaterThanOrEqual(2)
    expect(padded.length).toBeLessThanOrEqual(4)
  })

  it("reads the opening's authored ideas for turn 0", () => {
    expect(portForLocation("Tide Observatory")).toBe("tower")
    expect(arrivalAt("Tide Observatory")?.ideas).toEqual([
      "Ring the warning bell",
      "Check the lens for a trick",
      "Run down to the pier",
    ])
    expect(portOpenings.tower.ideas).toEqual([
      "Ring the warning bell",
      "Check the lens for a trick",
      "Run down to the pier",
    ])
    expect(readOpeningChoices("Tide Observatory")).toEqual([
      "Ring the warning bell",
      "Check the lens for a trick",
      "Run down to the pier",
    ])
    expect(readOpeningChoices("Harbor Docks")).toEqual([
      "Step aboard with the book",
      "Ask who cut the names",
      "Call the fading names aloud",
    ])
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/countPlayerActions\(events\) === 0/)
    expect(board).toMatch(/getOpeningChoices|readOpeningChoices/)
  })

  it("never builds a fallback choice from a pronoun", () => {
    const fromShe = ensurePlayableChoices([], {
      narration: "She waits by the lens. Orren Vale watches the ferry.",
    })
    expect(fromShe.join(" ")).not.toMatch(/\bTalk to (She|He|They|Her|Him|Them)\b/)
    expect(fromShe.some((choice) => /Orren/.test(choice))).toBe(true)

    const unnamed = ensurePlayableChoices([], {
      narration: "She closes the brass case. The lens is cold.",
    })
    expect(unnamed.join(" ")).not.toMatch(/\bTalk to (She|He|They|Her|Him|Them)\b/)
    expect(playableNarration("She waits at the rail.").choices.join(" ")).not.toMatch(
      /\bTalk to (She|He|They)\b/,
    )
  })

  it("keeps the newest beat fully expanded", () => {
    const latest = renderToStaticMarkup(
      React.createElement(StoryBeatView, { narration: LONG_BEAT, isLatest: true }),
    )
    expect(latest).toContain("salt corrosion")
    expect(latest).not.toContain("Show more")

    const older = renderToStaticMarkup(
      React.createElement(StoryBeatView, { narration: LONG_BEAT, isLatest: false }),
    )
    expect(older).not.toContain("Show more")
    expect(older).toContain("salt corrosion")
  })

  it("treats the guest limit as a save prompt, not an unconfirmed turn", () => {
    expect(isTransportTurnFailure("GUEST_TURN_LIMIT")).toBe(false)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/GUEST_TURN_LIMIT/)
    expect(board).toMatch(/onGuestTurnLimit/)
    expect(board).toMatch(/clearComposerDraft/)
    const room = read("components/game-room.tsx")
    expect(room).toMatch(/onGuestTurnLimit/)
    expect(room).toMatch(/GUEST_TURN_CAP/)
  })

  it("shows one guest save prompt", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/visible=\{false\}/)
    const room = read("components/game-room.tsx")
    expect(room).toMatch(/<GuestSavePrompt/)
    expect(room.match(/<GuestSavePrompt/g)).toHaveLength(1)
  })

  it("does not render markdown markers around player lines", () => {
    expect(splitPlayerActionMessage("**Lady Vesper:** I ring the warning bell.").speaker).toBe(
      "Lady Vesper",
    )
    const html = renderToStaticMarkup(
      React.createElement(NarrationPanel, {
        events: [
          {
            id: "act-1",
            session_id: "s1",
            player_id: "p1",
            event_type: "player_action",
            message: "**Lady Vesper**: I ring the warning bell.",
            created_at: "2026-12-20T00:00:00.000Z",
            dice_data: null,
          } as GameEvent,
        ],
      }),
    )
    expect(html).toContain("Lady Vesper")
    expect(html).toContain("I ring the warning bell.")
    expect(html).not.toContain("**")
  })
})
