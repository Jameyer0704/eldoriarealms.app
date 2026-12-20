/** When false (default), explicit-text features stay disabled (LEGAL_GATE_EXPLICIT_ENABLED). */
export function legalGateExplicitEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.LEGAL_GATE_EXPLICIT_ENABLED === "true"
}