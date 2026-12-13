const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const SAVE_STORY_TURN_THRESHOLD = 2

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