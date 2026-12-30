import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { recoverDmOutput } from "@/lib/game/dm-output"
import { parseRollRequest } from "@/lib/game/roll-request"
import { rollTurn } from "@/lib/game/roll-turn"

describe("DM pipeline review follow-up", () => {
  it("accepts a roll-only beat without voiding the turn", () => {
    const src = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(src).not.toMatch(/replace\(\/\^\.\*ROLL:\.\*\$\/gim/)
    const recovered = recoverDmOutput("🎲 ROLL: d20+2 Stealth (DC 14)")
    expect(recovered.parsed.diceRollRequested).toBeTruthy()
    expect(recovered.narration).not.toBe("The scene holds.")
    expect(
      rollTurn([
        {
          id: "n1",
          event_type: "narration",
          message: recovered.narration,
          player_id: "p1",
        },
      ])?.request.purpose,
    ).toBe("Stealth")
  })

  it("does not send a stream error after done", () => {
    const src = fs.readFileSync("app/api/dm/stream/route.ts", "utf8")
    expect(src).toMatch(/if \(!toldClient\) send\(\{ type: "error"/)
  })

  it("maps GUEST_TURN_LIMIT to the guest save prompt and refreshes usage", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    const room = fs.readFileSync("components/game-room.tsx", "utf8")
    const prompt = fs.readFileSync("components/game/guest-save-prompt.tsx", "utf8")
    expect(board).toMatch(/GUEST_TURN_LIMIT/)
    expect(board).toMatch(/onGuestTurnSettled/)
    expect(board).not.toMatch(/GUEST_TURN_LIMIT[\s\S]{0,180}setUpgradeOpen\(true\)/)
    expect(room).toMatch(/onGuestTurnSettled=\{isGuest \? refreshGuestTurns/)
    expect(prompt).toMatch(/GUEST_TURN_CAP/)
    expect(prompt).not.toMatch(/>= 4/)
  })

  it("keeps Retry from replaying a saved narration", () => {
    const src = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(src).toMatch(/countNarrationEvents\(rows\) > failedAction\.narrationCount/)
  })

  it("still parses the canonical roll line", () => {
    expect(parseRollRequest("🎲 ROLL: d20+2 for Stealth (DC 14)")?.purpose).toBe("Stealth")
  })
})
