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