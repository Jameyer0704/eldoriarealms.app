import {
  isRegionEligibleForExplicit,
  type RegionGateRequest,
} from "@/lib/ai/mature-region"

/**
 * Compile-time enable for explicit sexual narration (K1b + K2 shipped).
 * Runtime still requires `process.env.LEGAL_GATE_EXPLICIT_ENABLED === "true"` and a US-eligible region.
 */
export const LEGAL_GATE_EXPLICIT_ENABLED = true

export type { RegionGateRequest } from "@/lib/ai/mature-region"

function envExplicitFlagOn(env: Record<string, string | undefined>): boolean {
  return env.LEGAL_GATE_EXPLICIT_ENABLED === "true"
}

/**
 * Legal + region gate for explicit text (not the full player eligibility chain).
 */
export function explicitTextAllowed(
  req?: RegionGateRequest,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (!LEGAL_GATE_EXPLICIT_ENABLED) return false
  if (!envExplicitFlagOn(env)) return false
  if (!isRegionEligibleForExplicit(req)) return false
  return true
}

/** All explicit prerequisites except per-tale cap (apply cap separately on heat). */
export function explicitLegalAndRegionAllowed(
  req?: RegionGateRequest,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return explicitTextAllowed(req, env)
}