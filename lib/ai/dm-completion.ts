/** DM returned 200/stream end but no playable narration. */
export const DM_EMPTY_COMPLETION = "DM_EMPTY_COMPLETION"

export function isBlankDmCompletion(text: string | null | undefined): boolean {
  return !text || text.trim().length === 0
}

export function assertDmCompletion(text: string): string {
  if (isBlankDmCompletion(text)) {
    throw new Error(DM_EMPTY_COMPLETION)
  }
  return text
}