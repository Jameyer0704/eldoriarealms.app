/**
 * Legal gate: explicit sexual narration stays off until counsel enables it in code.
 * While false, heat resolvers clamp `explicit` → `steamy` and M3 prompt text is never injected.
 */
export const EXPLICIT_CONTENT_ENABLED = false

export function explicitContentAllowed(): boolean {
  return EXPLICIT_CONTENT_ENABLED
}