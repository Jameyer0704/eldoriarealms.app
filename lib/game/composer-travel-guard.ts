/** True when an unsent composer line should block map travel (not a failed-send retry held outside the box). */
export function composerDraftBlocksTravel(
  draft: string,
  failedDraft: string | null | undefined,
): boolean {
  const text = draft.trim()
  if (!text) return false
  if (failedDraft?.trim() === text) return false
  return true
}

export const PAUSED_CHECK_TRAVEL_MESSAGE = "Finish the saved check before you travel."
export const DRAFT_TRAVEL_MESSAGE = "Send or clear your draft to travel."
export const BUSY_TRAVEL_MESSAGE = "Finish the moment you're in before you travel."

/** Travel stays blocked for a paused check or a real draft, each with its own message. */
export function travelBlockMessage(input: {
  draft: string
  failedDraft?: string | null
  pendingRoll?: boolean
  busy?: boolean
}): string | null {
  if (input.pendingRoll) return PAUSED_CHECK_TRAVEL_MESSAGE
  if (composerDraftBlocksTravel(input.draft, input.failedDraft)) return DRAFT_TRAVEL_MESSAGE
  if (input.busy) return BUSY_TRAVEL_MESSAGE
  return null
}