import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { revealLatestNarration } from "@/lib/client/scroll-story-log"
import {
  SAVE_STORY_TURN_THRESHOLD,
  shouldShowGuestSavePrompt,
  shouldShowSaveStoryBanner,
} from "@/lib/game/save-story"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Iris learnability: first-turn Story and composer", () => {
  it("opens Story on turn 1 and shows the coach hint", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/shouldOpenStoryOnTurnOne/)
    expect(board).toMatch(/Type what you do, or tap a suggestion\./)
    expect(board).toMatch(/countPlayerActions\(events\)/)
    const hint = board.indexOf("Type what you do, or tap a suggestion.")
    const write = board.indexOf('id="hero-move"')
    expect(hint).toBeGreaterThan(-1)
    expect(write).toBeGreaterThan(hint)
  })

  it("renders Approach and quick actions outside the closed Options tray", () => {
    const board = read("components/game-board.tsx")
    const tray = board.indexOf('id="move-options"')
    const approach = board.indexOf("<ApproachPills")
    const glance = board.indexOf("<QuickGlanceStrip")
    expect(approach).toBeGreaterThan(-1)
    expect(glance).toBeGreaterThan(-1)
    expect(tray).toBeGreaterThan(approach)
    expect(tray).toBeGreaterThan(glance)
    expect(board.match(/<ApproachPills/g)).toHaveLength(1)
    expect(board.match(/<QuickGlanceStrip/g)).toHaveLength(1)
    expect(board).toMatch(/onPrefill=\{prefillCompanionPrompt\}/)
  })
})

describe("Iris learnability: one save prompt", () => {
  it("shows the guest prompt from turn 3 and hides the banner while it is open", () => {
    expect(SAVE_STORY_TURN_THRESHOLD).toBe(2)
    expect(shouldShowGuestSavePrompt({ isGuest: true, guestTurnsUsed: 2, dismissed: false })).toBe(false)
    expect(shouldShowGuestSavePrompt({ isGuest: true, guestTurnsUsed: 3, dismissed: false })).toBe(true)
    expect(shouldShowGuestSavePrompt({ isGuest: true, guestTurnsUsed: 3, dismissed: true })).toBe(false)
    expect(shouldShowGuestSavePrompt({ isGuest: true, guestTurnsUsed: GUEST_TURN_CAP, dismissed: true })).toBe(true)
    expect(shouldShowGuestSavePrompt({ isGuest: false, guestTurnsUsed: 4, dismissed: false })).toBe(false)

    expect(
      shouldShowSaveStoryBanner({
        isGuest: true,
        playerActionCount: 2,
        dismissed: false,
      }),
    ).toBe(true)
    expect(
      shouldShowGuestSavePrompt({
        isGuest: true,
        guestTurnsUsed: 3,
        dismissed: false,
      }),
    ).toBe(true)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/visible=\{false\}/)
    expect(board).toMatch(/guestTurnsUsed/)
    const room = read("components/game-room.tsx")
    expect(room).toMatch(/guestTurnsUsed=\{guestTurnsUsed\}/)
    expect(room).toMatch(/guestSavePromptDismissed=\{guestPromptDismissed\}/)
    const prompt = read("components/game/guest-save-prompt.tsx")
    expect(prompt).toMatch(/shouldShowGuestSavePrompt/)
  })
})

describe("Iris learnability: scroll and Quests", () => {
  it("reveals the rest of a latest beat that still fits in the log", () => {
    const latest = {
      getBoundingClientRect: () => ({ top: 40, bottom: 220, height: 180 }),
    }
    const viewport = {
      scrollTop: 0,
      clientHeight: 200,
      querySelectorAll: () => [latest],
      getBoundingClientRect: () => ({ top: 0, bottom: 200 }),
    }
    const root = {
      querySelector: () => viewport,
    }
    expect(revealLatestNarration(root as unknown as HTMLDivElement)).toBe(true)
    expect(viewport.scrollTop).toBe(60)
  })

  it("scrolls the open story log when new narration arrives", () => {
    const board = read("components/game-board.tsx")
    expect(board).not.toMatch(/if \(!canvas \|\| reading \|\| !logRoot\) return/)
    expect(board).toMatch(/revealLatestNarration\(logRoot\)/)
    expect(board).toMatch(/scrollStoryLogToEnd\(logRoot\)/)
    expect(board).toMatch(/play-journal/)
    expect(board).not.toMatch(/play-journal"\)\?\.scrollIntoView/)
    expect(board).toMatch(/isStoryLogNearEnd\(logRoot\)/)
    expect(board).toMatch(/\[canvas, reading, logRoot, events, streamingNarration, turnBusy\]/)
  })

  it("keeps top-bar Quests on the Journal Quests tab", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/onOpenQuests=\{openQuestJournal\}/)
    expect(board).toMatch(/setJournalTabRequest\("quests"\)/)
    expect(board).toMatch(/setJournalTabNonce/)
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/onOpenQuests \? onOpenQuests\(\) : openPlayChromeNav\("quests"\)/)
  })
})
