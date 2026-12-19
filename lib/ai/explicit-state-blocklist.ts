/**
 * US states where explicit text must not run (law bot Legal gate, overhaul-order.md).
 * @see https://github.com/Jameyer0704/eldoriarealms.app/blob/main/overhaul-order.md#legal-gate
 */
export const EXPLICIT_TEXT_BLOCKED_STATES = ["SD", "OH", "IA"] as const

/** @deprecated Prefer `EXPLICIT_TEXT_BLOCKED_STATES`. */
export const EXPLICIT_BLOCKED_STATES: readonly string[] = EXPLICIT_TEXT_BLOCKED_STATES