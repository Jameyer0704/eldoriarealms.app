/**
 * US states where explicit text must not run (law bot Legal gate, overhaul-order.md).
 * @see https://github.com/Jameyer0704/eldoriarealms.app/blob/main/overhaul-order.md#legal-gate
 */
export const EXPLICIT_TEXT_BLOCKED_STATES = ["SD", "OH", "IA"] as const

/** Georgia SB 540 — revisit geo rules before this date (law bot Legal gate). */
export const EXPLICIT_TEXT_GA_SB540_EFFECTIVE_UTC = "2027-07-01"

const BLOCKED_STATE_SET = new Set<string>(
  EXPLICIT_TEXT_BLOCKED_STATES.map((code) => code.toUpperCase()),
)

export function isExplicitTextBlockedState(
  stateCode: string | null | undefined,
): boolean {
  if (!stateCode) return false
  const normalized = stateCode.trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(normalized)) return false
  return BLOCKED_STATE_SET.has(normalized)
}

/** @deprecated Prefer `EXPLICIT_TEXT_BLOCKED_STATES`. */
export const EXPLICIT_BLOCKED_STATES: readonly string[] = EXPLICIT_TEXT_BLOCKED_STATES