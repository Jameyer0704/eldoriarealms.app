import fs from "node:fs"
import { describe, expect, it } from "vitest"
import { readDmStream } from "@/lib/ai/read-dm-stream"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import {
  acceptDiceFollowUp,
  fallbackDiceOutcome,
} from "@/lib/game/dice-follow-up"
import { parseRollRequest } from "@/lib/game/roll-request"
import { claimMatches, releaseSavedCheck, rollTurn } from "@/lib/game/roll-turn"

function sseResponse(chunks: string[]) {
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
      controller.close()
    },
  })
  return new Response(stream, { status: 200 })
}

const intent = {
  id: "a",
  event_type: "player_action",
  player_id: "p",
  message: "**Lady Vesper:** I watch the estuary for the blue lights.",
}
const check = {
  id: "b",
  event_type: "narration",
  player_id: "p",
  message: "The lights thin out.\n🎲 ROLL: d20+2 for Perception (DC 14)",
}
const failedRoll = {
  id: "c",
  event_type: "dice_roll",
  player_id: "p",
  message: "Natural 11 + 2 = 13 vs DC 14 · Perception · Failure",
  dice_data: {
    dice: "d20",
    results: [11],
    total: 13,
    dc: 14,
    modifier: 2,
    purpose: "Perception",
    success: false,
    requestId: "b",
  },
}

describe("failed roll continues into the next turn", () => {
  it("clears the saved check once the failed outcome is narrated", () => {
    const outcome = {
      id: "e",
      event_type: "narration",
      player_id: "p",
      message: encodeNarrationMessage(
        "The lantern finds your sleeve. The guard turns, and the estuary goes quiet.",
        ["Step back from the rail", "Call out for Ysera"],
      ),
    }
    expect(rollTurn([intent, check, failedRoll])?.saved?.data.success).toBe(false)
    expect(rollTurn([intent, check, failedRoll, outcome])).toBeNull()
  })

  it("keeps a failed-check reply that echoes the roll the player already made", () => {
    const action = "[DICE ROLL RESULT] Perception: d20+2, total 13 vs DC 14. FAILURE "
    const accepted = acceptDiceFollowUp(
      "You slip on the wet stone and the watch hears you\n🎲 ROLL: d20+2 for Perception (DC 14)",
      action,
    )
    expect(accepted).not.toBeNull()
    expect(accepted?.narration).toMatch(/watch hears you/)
    expect(parseRollRequest(accepted?.narration ?? "")).toBeNull()
    const outcome = {
      id: "e",
      event_type: "narration",
      player_id: "p",
      message: encodeNarrationMessage(accepted!.narration, accepted!.choices),
    }
    expect(rollTurn([intent, check, failedRoll, outcome])).toBeNull()
  })

  it("resolves a failed check with fallback narration when the narrator cannot finish", () => {
    const narration = fallbackDiceOutcome(failedRoll.dice_data)
    expect(narration).toMatch(/fails/i)
    expect(narration).not.toMatch(/DM_UNAVAILABLE|narrator stopped|Narration paused/i)
    expect(parseRollRequest(narration)).toBeNull()
    const outcome = {
      id: "e",
      event_type: "narration",
      player_id: "p",
      message: narration,
    }
    expect(rollTurn([intent, check, failedRoll, outcome])).toBeNull()
  })

  it("does not discard a streamed failed-check reply that ends with reset and DM_UNAVAILABLE", async () => {
    const seen: string[] = []
    await readDmStream(
      sseResponse([
        'data: {"type":"roll","roll":{"dice":"d20","results":[11],"modifier":2,"total":13,"purpose":"Perception","success":false,"dc":14}}\n\n',
        'data: {"type":"delta","text":"The lantern finds your sleeve. The guard turns."}\n\n',
        'data: {"type":"reset"}\n\n',
        'data: {"type":"error","code":"DM_UNAVAILABLE"}\n\n',
      ]),
      (text) => seen.push(text),
    )
    expect(seen.at(-1)).toBe("The lantern finds your sleeve. The guard turns.")
  })

  it("keeps a released failed check matchable so fallback narration can close it", () => {
    const claim = { id: "c", requestId: "b", attempt: "attempt-1" }
    const saved = {
      ...failedRoll,
      dice_data: {
        ...failedRoll.dice_data,
        requestId: "b",
        attempt: "attempt-1",
        expires: Date.now() + 60_000,
      },
    }
    const released = {
      ...saved,
      dice_data: releaseSavedCheck(saved.dice_data, claim),
    }
    const turn = rollTurn([intent, check, released])
    expect(claimMatches(turn, claim)).toBe(true)

    const outcome = {
      id: "e",
      event_type: "narration",
      player_id: "p",
      message: fallbackDiceOutcome(failedRoll.dice_data),
    }
    expect(rollTurn([intent, check, released, outcome])).toBeNull()
  })

  it("clears the paused-check banner once the saved check is gone", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/if \(rows && !rollTurn\(rows\)\)/)
    expect(board).toMatch(/Narration paused/)
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    const fallbackAt = engine.indexOf("const narration = fallbackDiceOutcome(rollData)")
    const releaseAt = engine.indexOf("releaseSavedCheck(rollData, claim)")
    expect(fallbackAt).toBeGreaterThan(-1)
    expect(releaseAt).toBeGreaterThan(fallbackAt)
  })
})
