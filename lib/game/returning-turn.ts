import type { GameEvent } from "@/lib/types"
import { parseStakedChoice } from "./dm-choices"
import { formatPlayerActionMessage } from "./events"
import { PENDING_TURN_PREFIX } from "./pending-turn"

// A player action may be the only retained conversation while the narrator
// finishes. Derive the panel anew from the current rows on every render.
export function storyPanel(state: {
  initializing: boolean
  hasNarration: boolean
  stream: string | null
  courtStage?: string
}) {
  if (state.stream || state.hasNarration) return "story"
  if (state.initializing) return "loading"
  if (state.courtStage && state.courtStage !== "invited") return "return"
  return "retry"
}

type Anchor = { after: string; started: number }

function isNarratorFailure(event: GameEvent) {
  return event.event_type === "system" && /momentarily unavailable|isn't connected yet/.test(event.message)
}

// Scope to this tab. The existing draft is the only copy of the player's words.
export function markTurn(session: string, events?: GameEvent[]) {
  try {
    const key = PENDING_TURN_PREFIX + session
    // A reported failure ends an attempt, even if the player retries with
    // identical words. An unconfirmed action alone is not a new boundary.
    // Older mobile browsers lack findLast. A runtime error here silently
    // discards the marker needed to confirm a turn after a reload.
    const history = events ?? []
    let after = history[history.length - 1]?.id
    for (let i = history.length - 1; i >= 0; i--) {
      const event = history[i]
      if (event.event_type === "narration" || isNarratorFailure(event)) {
        after = event.id
        break
      }
    }
    if (after) sessionStorage.setItem(key, JSON.stringify({ after, started: Date.now() }))
    else sessionStorage.removeItem(key)
  } catch {
    // Storage is optional. Never block a send when unavailable.
  }
}

export function readTurn(session: string): Anchor | null {
  try {
    const anchor = JSON.parse(sessionStorage.getItem(PENDING_TURN_PREFIX + session) ?? sessionStorage.getItem("eldoria:turn:" + session) ?? "null")
    if (typeof anchor?.after === "string" && Number.isFinite(anchor.started)) return anchor
  } catch {
    // A missing marker cannot authorize clearing a draft.
  }
  return null
}

// Never infer confirmation from an earlier use of the same words.
export function returningTurn(
  events: GameEvent[],
  anchor: Anchor,
  playerId: string,
  name: string | null | undefined,
  draft: string,
  now: number,
) {
  const age = now - anchor.started
  const index = events.findIndex((event) => event.id === anchor.after)
  if (age < 0 || !draft.trim()) return "unknown"
  if (index < 0) return age < 10_000 ? "checking" : "unknown"
  const later = events.slice(index + 1)
  const action = later.findIndex((event) => event.event_type === "player_action")
  if (action < 0) return age < 10_000 ? "checking" : "unknown"
  const saved = later[action]
  if (
    saved.player_id !== playerId ||
    ![draft.trim(), parseStakedChoice(draft, 0).text].some(
      (value) => saved.message === formatPlayerActionMessage(name, value),
    )
  )
    return "unknown"
  for (const event of later.slice(action + 1)) {
    if (event.event_type === "player_action") return "unknown"
    if (isNarratorFailure(event)) return "failed"
    if (event.event_type === "narration" && event.player_id === playerId && event.message.trim())
      return "answered"
  }
  return age < 90_000 ? "waiting" : "unknown"
}

/** A saved reply wins over a later stream or reload error for the same words. */
export function savedReplyFollowsAction(
  events: GameEvent[],
  playerId: string,
  name: string | null | undefined,
  draft: string,
): boolean {
  const words = draft.trim()
  if (!words) return false
  const accepted = [words, parseStakedChoice(words, 0).text]
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i]
    if (event.event_type !== "player_action" || event.player_id !== playerId) continue
    if (!accepted.some((value) => event.message === formatPlayerActionMessage(name, value))) continue
    return events.slice(i + 1).some(
      (later) => later.event_type === "narration" && later.player_id === playerId && later.message.trim(),
    )
  }
  return false
}
