/** Leave headroom under the `/api/dm/stream` `maxDuration` of 60s. */
export const DM_WALL_BUDGET_MS = 50_000
export const DM_TURN_ATTEMPT_MS = 22_000
export const DM_OPENING_ATTEMPT_MS = 18_000
export const DM_MIN_ATTEMPT_MS = 1_500

export function remainingDmBudgetMs(
  startedAt: number,
  now = Date.now(),
  budgetMs = DM_WALL_BUDGET_MS,
): number {
  return Math.max(0, budgetMs - (now - startedAt))
}

export function dmAttemptTimeoutMs(opts: {
  opening: boolean
  remainingMs: number
}): number {
  const cap = opts.opening ? DM_OPENING_ATTEMPT_MS : DM_TURN_ATTEMPT_MS
  return Math.min(cap, Math.max(0, opts.remainingMs))
}

export function canStartDmAttempt(remainingMs: number): boolean {
  return remainingMs >= DM_MIN_ATTEMPT_MS
}

export function isDmTimeoutError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const name = "name" in err ? String(err.name) : ""
  const message = "message" in err ? String(err.message) : ""
  return (
    name === "TimeoutError" ||
    name === "AbortError" ||
    /TimeoutError|aborted|The operation was aborted/i.test(message)
  )
}
