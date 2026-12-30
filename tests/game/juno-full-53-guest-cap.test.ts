import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { guestTurnMeterLabel } from "@/lib/game/guest-turn-meter"
import { shouldShowGuestSavePrompt } from "@/lib/game/save-story"
import { isTransportTurnFailure } from "@/lib/game/composer-draft"
import { composerDraftBlocksTravel } from "@/lib/game/composer-travel-guard"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Juno full-53 guest cap and failed-turn display", () => {
  it("shows the signup sheet when the server refuses a guest turn, even before turn 3", () => {
    expect(
      shouldShowGuestSavePrompt({
        isGuest: true,
        guestTurnsUsed: 1,
        dismissed: false,
        capRefused: true,
      }),
    ).toBe(true)
    expect(
      shouldShowGuestSavePrompt({
        isGuest: true,
        guestTurnsUsed: 1,
        dismissed: true,
        capRefused: true,
      }),
    ).toBe(true)
    expect(isTransportTurnFailure("GUEST_TURN_LIMIT")).toBe(false)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/GUEST_TURN_LIMIT/)
    expect(board).toMatch(/onGuestTurnLimit/)
    expect(board).not.toMatch(/GUEST_TURN_LIMIT[\s\S]{0,220}Turn unconfirmed/)

    const room = read("components/game-room.tsx")
    expect(room).toMatch(/capRefused/)
    expect(room).toMatch(/setGuestCapRefused\(true\)/)
    const prompt = read("components/game/guest-save-prompt.tsx")
    expect(prompt).toMatch(/capRefused/)
  })

  it("keeps the guest meter on the guest cap instead of the free daily 12", () => {
    expect(guestTurnMeterLabel({ isGuest: true, used: 1, limit: 12 })).toBe(`1 / ${GUEST_TURN_CAP} guest turns`)
    const board = read("components/game-board.tsx")
    const meter = board.slice(board.indexOf("turnsLabel="), board.indexOf("turnsExhausted="))
    expect(meter).toMatch(/isGuest/)
    expect(meter).toMatch(/GUEST_TURN_CAP/)
    expect(meter).toMatch(/guestTurnsUsed/)
    expect(meter.indexOf("GUEST_TURN_CAP")).toBeLessThan(meter.indexOf("quotaView.limit"))
  })

  it("does not restore a failed action into the composer, so travel stays available after reload", () => {
    expect(composerDraftBlocksTravel("", "Ask who moved the lamps")).toBe(false)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/loadFailedTurn/)
    expect(board).toMatch(/releaseFailedDraft/)
    expect(board).toMatch(/unsentDraftBlocksTravel = failedAction\s*\?\s*false/)
    expect(board).not.toMatch(/setPlayerAction\(loadFailedTurn/)
  })
})
