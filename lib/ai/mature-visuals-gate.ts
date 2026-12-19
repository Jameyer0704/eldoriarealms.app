/**
 * Explicit mature imagery is always off in this release (no compliant provider).
 * Scene/portrait routes must keep PG-13 image constraints regardless of narration heat.
 */
export const MATURE_EXPLICIT_IMAGES_ENABLED = false

export function matureVisualsAllowed(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (!MATURE_EXPLICIT_IMAGES_ENABLED) return false
  if (env.MATURE_VISUALS_ENABLED !== "1") return false
  const legal = env.LEGAL_GATE_MATURE_VISUALS
  if (!legal || !legal.trim()) return false
  return true
}