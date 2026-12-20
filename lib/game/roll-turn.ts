import { parseRollRequest } from "./roll-request"
import type { DiceRoll } from "@/lib/types"

type Entry = { id: string; event_type: string; message: string; player_id: string | null; dice_data?: unknown }
export type RollClaim = { id: string; requestId: string; attempt: string }
export type SavedCheck = DiceRoll & { attempt?: string; expires?: number; requestId?: string }

// Input is chronological. System notices (including provider errors) never
// answer a check. A later player action or narration supersedes it.
export function rollTurn(events: readonly Entry[]) {
  let result: Entry | undefined
  for (let index = events.length - 1; index >= 0; index--) {
    const row = events[index]
    if (row.event_type === "player_action") return null
    if (row.event_type === "dice_roll") {
      if (result) return null
      result = row
    }
    if (row.event_type !== "narration") continue
    const request = parseRollRequest(row.message.split("\n__choices__:")[0])
    if (!request) return null
    if (!result) return { request, requestId: row.id, saved: null }
    const data = result.dice_data as SavedCheck | null
    if (!result.player_id || !data || data.dice !== request.dice || data.purpose !== request.purpose ||
        (data.requestId && data.requestId !== row.id) || data.modifier !== request.modifier ||
        data.dc !== request.dc || !Number.isFinite(data.total) || !Array.isArray(data.results) ||
        !data.results.length || !data.results.every(Number.isFinite)) return null
    return { request, requestId: row.id, saved: { id: result.id, player: result.player_id, data } }
  }
  return null
}

export function claimMatches(turn: ReturnType<typeof rollTurn>, claim: RollClaim) {
  return turn?.requestId === claim.requestId && turn.saved?.id === claim.id &&
    turn.saved.data.attempt === claim.attempt
}

/** Drop the in-flight lease without forgetting which attempt still owns the check. */
export function releaseSavedCheck(data: SavedCheck, claim: RollClaim): SavedCheck {
  return { ...data, requestId: claim.requestId, attempt: claim.attempt, expires: 0 }
}
