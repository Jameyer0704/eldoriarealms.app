/**
 * Explicit mature imagery stays disabled until legal + processor gates are set in the environment.
 */
export function matureVisualsAllowed(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.MATURE_VISUALS_ENABLED !== "1") return false
  const legal = env.LEGAL_GATE_MATURE_VISUALS
  if (!legal || !legal.trim()) return false
  return true
}