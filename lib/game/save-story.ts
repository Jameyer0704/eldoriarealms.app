import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const SAVE_STORY_TURN_THRESHOLD = 2
export const GUEST_SAVE_PROMPT_TURN = 3

export function shouldOpenStoryOnTurnOne(playerActionCount: number): boolean {
  return playerActionCount === 0
}

/** Story starts open on a new game and after a reload. */
export function shouldOpenStoryOnLoad(): boolean {
  return true
}

export function shouldShowGuestSavePrompt(input: {
  isGuest: boolean
  guestTurnsUsed: number
  dismissed: boolean
  capRefused?: boolean
}): boolean {
  if (!input.isGuest) return false
  if (input.capRefused) return true
  if (input.guestTurnsUsed < GUEST_SAVE_PROMPT_TURN) return false
  if (input.dismissed && input.guestTurnsUsed < GUEST_TURN_CAP) return false
  return true
}

export function countPlayerActions(events: { event_type: string }[]): number {
  return events.reduce((n, event) => n + (event.event_type === "player_action" ? 1 : 0), 0)
}

export function shouldShowSaveStoryBanner(input: {
  isGuest: boolean
  playerActionCount: number
  dismissed: boolean
}): boolean {
  return input.isGuest && !input.dismissed && input.playerActionCount >= SAVE_STORY_TURN_THRESHOLD
}

export function saveStorySignupHref(sessionId: string): string {
  if (!SESSION_ID.test(sessionId)) return "/signup"
  return `/signup?next=${encodeURIComponent(`/game/${sessionId}`)}`
}

export function saveStoryLoginHref(sessionId: string): string {
  if (!SESSION_ID.test(sessionId)) return "/login"
  return `/login?next=${encodeURIComponent(`/game/${sessionId}`)}`
}