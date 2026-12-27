import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { isTruncatedDmCompletion } from "@/lib/ai/dm-completion"
import { isTransportTurnFailure } from "@/lib/game/composer-draft"
import { turnErrorCopy } from "@/lib/game/turn-error-copy"
import { claimMatches, releaseSavedCheck, rollTurn } from "@/lib/game/roll-turn"
import { acceptDiceFollowUp, fallbackDiceOutcome } from "@/lib/game/dice-follow-up"
import {
  clearPendingTurn,
  loadPendingTurn,
  savePendingTurn,
} from "@/lib/game/pending-turn"
import { clientActionAlreadyResolved, keepFreshClientActionId } from "@/lib/game/client-action"
import { classifyPlayTurnFailure } from "@/lib/game/play-turn-failure"

const SESSION = "11111111-1111-4111-8111-111111111111"

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = { ...initial }
  return {
    get length() {
      return Object.keys(data).length
    },
    clear() {
      for (const key of Object.keys(data)) delete data[key]
    },
    getItem(key: string) {
      return data[key] ?? null
    },
    key(index: number) {
      return Object.keys(data)[index] ?? null
    },
    removeItem(key: string) {
      delete data[key]
    },
    setItem(key: string, value: string) {
      data[key] = value
    },
  }
}

describe("M1 failed dice roll must not lock the tale", () => {
  const request = {
    id: "n1",
    event_type: "narration",
    message: "The lock sticks.\n🎲 ROLL: d20+2 for Sleight of Hand (DC 14)",
    player_id: "p1",
  }
  const saved = {
    id: "d1",
    event_type: "dice_roll",
    message: "5",
    player_id: "p1",
    dice_data: {
      dice: "d20",
      results: [3],
      modifier: 2,
      total: 5,
      purpose: "Sleight of Hand",
      success: false,
      dc: 14,
      requestId: "n1",
      attempt: "a1",
      expires: 0,
    },
  }

  it("keeps a failed saved check pending until narration answers it", () => {
    const pending = rollTurn([request, saved])
    expect(pending?.saved?.data.success).toBe(false)
    expect(pending?.requestId).toBe("n1")
  })

  it("accepts outcome narration after stripping an echoed failed check", () => {
    const action = "[DICE ROLL RESULT] Sleight of Hand: d20+2, total 5 vs DC 14. FAILURE"
    const echoed =
      "The pick snaps. The chest stays shut.\n🎲 ROLL: d20+2 for Sleight of Hand (DC 14)"
    const accepted = acceptDiceFollowUp(echoed, action)
    expect(accepted?.narration).toMatch(/chest stays shut/i)
    expect(accepted?.narration).not.toMatch(/ROLL:/i)
  })

  it("writes a short failure outcome when the narrator cannot finish", () => {
    const line = fallbackDiceOutcome({
      purpose: "Sleight of Hand",
      total: 5,
      dc: 14,
      success: false,
    })
    expect(line).toMatch(/fail/i)
    expect(line).toMatch(/5 vs DC 14/)
    expect(isTruncatedDmCompletion(line)).toBe(false)
  })

  it("releases the lease without dropping the attempt id the claim still needs", () => {
    const { attempt: _dropped, expires: _lease, ...rollOnly } = saved.dice_data
    const released = releaseSavedCheck(rollOnly, {
      id: "d1",
      requestId: "n1",
      attempt: "a1",
    })
    expect(released.attempt).toBe("a1")
    expect(released.expires).toBe(0)
    const pending = rollTurn([request, { ...saved, dice_data: released }])
    expect(claimMatches(pending, { id: "d1", requestId: "n1", attempt: "a1" })).toBe(true)
  })

  it("resolves a failed roll to narration or a retry, never a permanent pause lock", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/fallbackDiceOutcome/)
    expect(engine).toMatch(/releaseSavedCheck/)
    expect(board).not.toMatch(/Narration paused\. Continue the saved check or reload to sync\./)
    expect(classifyPlayTurnFailure({ roll: true, code: "DM_UNAVAILABLE" }).kind).toBe("roll-retry")
  })
})

describe("M2 guest turns confirm instead of showing Turn unconfirmed", () => {
  it("does not treat a guest-cap refusal as an unconfirmed transport failure", () => {
    expect(isTransportTurnFailure("GUEST_TURN_LIMIT")).toBe(false)
    expect(turnErrorCopy({ code: "GUEST_TURN_LIMIT" }).kind).toBe("guest-cap")
    const classified = classifyPlayTurnFailure({ code: "GUEST_TURN_LIMIT", guest: true })
    expect(classified.kind).toBe("guest-cap")
    expect(classified.uncertain).toBe(false)
    expect(classified.message).not.toMatch(/Turn unconfirmed/)
  })

  it("still treats a dropped stream with no reply as unconfirmed", () => {
    const classified = classifyPlayTurnFailure({ code: "TURN_UNCONFIRMED" })
    expect(classified.kind).toBe("unconfirmed")
    expect(classified.uncertain).toBe(true)
  })

  it("wires the guest-cap refusal onto the save prompt instead of Turn unconfirmed", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    const room = fs.readFileSync("components/game-room.tsx", "utf8")
    expect(board).toMatch(/GUEST_TURN_LIMIT/)
    expect(board).toMatch(/classifyPlayTurnFailure/)
    expect(room).toMatch(/GUEST_TURN_CAP/)
    expect(room).toMatch(/onGuestTurnLimit|guestTurnsUsed/)
  })
})

describe("M3 narrator-stopped guest turns survive reload", () => {
  it("keeps a finished choices beat playable when the last action is a short word", () => {
    expect(
      isTruncatedDmCompletion(
        "Ysra waits by the rope.\n[CHOICES]\nAsk her about the tide\nWatch the quay\nHelp me",
      ),
    ).toBe(false)
    expect(
      isTruncatedDmCompletion("The crate is heavy.\n[CHOICES]\nAsk for help\nLeave it\nLift it"),
    ).toBe(false)
    expect(
      isTruncatedDmCompletion("Orren nods.\n[CHOICES]\nStay here\nAsk why\nFollow you"),
    ).toBe(false)
    expect(isTruncatedDmCompletion("Lantern light shakes.\n[CHOICES]")).toBe(false)
    expect(isTruncatedDmCompletion("The rope frays where")).toBe(true)
  })

  it("stores the pending action and client action id across reload", () => {
    const storage = memoryStorage()
    savePendingTurn(storage, SESSION, {
      actionId: "act-1",
      text: "I ask Ysra about the tide.",
      uncertain: false,
    })
    expect(loadPendingTurn(storage, SESSION)).toEqual({
      actionId: "act-1",
      text: "I ask Ysra about the tide.",
      uncertain: false,
    })
    clearPendingTurn(storage, SESSION)
    expect(loadPendingTurn(storage, SESSION)).toBeNull()
    savePendingTurn(storage, "fixture-thread", {
      actionId: "act-1",
      text: "I ask Seraphine about the lamps.",
      uncertain: false,
    })
    expect(loadPendingTurn(storage, "fixture-thread")?.text).toBe("I ask Seraphine about the lamps.")
    expect(loadPendingTurn(storage, "../session")).toBeNull()
  })

  it("treats a retry with the same client action id as already resolved", () => {
    expect(
      clientActionAlreadyResolved({
        actionId: "act-1",
        lastClientActionId: "act-1",
        latestEventType: "narration",
      }),
    ).toBe(true)
    expect(
      clientActionAlreadyResolved({
        actionId: "act-1",
        lastClientActionId: "act-1",
        latestEventType: "player_action",
      }),
    ).toBe(false)
    expect(
      clientActionAlreadyResolved({
        actionId: "act-2",
        lastClientActionId: "act-1",
        latestEventType: "narration",
      }),
    ).toBe(false)
  })

  it("keeps the saved client action id when a delayed memory write lands", () => {
    const payload = keepFreshClientActionId(
      { lastClientActionId: "act-1", scene: { where: "Quay" } },
      { lastClientActionId: "act-0", scene: { where: "Quay" } },
    )
    expect(payload.lastClientActionId).toBe("act-1")
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/keepFreshClientActionId/)
  })

  it("restores Retry from pending storage after reload and reuses the action id", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    const route = fs.readFileSync("app/api/dm/stream/route.ts", "utf8")
    expect(board).toMatch(/loadPendingTurn/)
    expect(board).toMatch(/savePendingTurn/)
    expect(board).toMatch(/actionId/)
    expect(route).toMatch(/actionId/)
    expect(classifyPlayTurnFailure({ code: "DM_UNAVAILABLE" }).kind).toBe("narrator-stopped")
    expect(classifyPlayTurnFailure({ code: "DM_UNAVAILABLE" }).message).toMatch(/retry/i)
  })
})
