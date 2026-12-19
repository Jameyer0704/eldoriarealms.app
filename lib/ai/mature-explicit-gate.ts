import {
  isRegionEligibleForExplicit,
  type RegionGateRequest,
} from "@/lib/ai/mature-region"

/**
 * Explicit sexual narration stays off until legal enables the env flag.
 * This compile-time switch must remain false until a later commit flips it with the state list.
 */
export const LEGAL_GATE_EXPLICIT_ENABLED = false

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