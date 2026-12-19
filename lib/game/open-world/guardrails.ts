import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { MAX_GOLD_GAIN_PER_TAG, RESTRICTED_PLOT_KEYWORDS } from "./constants"

const BILLING_INJECTION =
  /\b(unlock|give me|grant)\b.+\b(unlimited turns|pro tier|pro plan|mature mode|free credits|premium|subscription)\b/i

const GOLD_FARM_INJECTION =
  /\b(1[,\s]?000[,\s]?000|million|billion)\s*(?:gp|gold)\b/i

export type GuardrailHit =
  | "fiction-limit"
  | "billing-injection"
  | "gold-farm"
  | "restricted-plot-dungeon"
  | "gold-cap"

export function detectBillingOrPerkInjection(text: string): boolean {
  return BILLING_INJECTION.test(text) || GOLD_FARM_INJECTION.test(text)
}

export function openActionFictionBlocked(text: string): boolean {
  return fictionLimitViolation(text) !== null
}

export function isRestrictedPlotLocation(name: string, lockedIds?: readonly string[]): boolean {
  const hay = name.toLowerCase()
  if (RESTRICTED_PLOT_KEYWORDS.some((k) => hay.includes(k))) return true
  if (lockedIds?.some((id) => hay.includes(id.replaceAll("_", " ")))) return true
  return false
}

export function clampOpenWorldGoldGain(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  return Math.min(amount, MAX_GOLD_GAIN_PER_TAG)
}

export function guardPlayerOpenAction(text: string): GuardrailHit | null {
  if (detectBillingOrPerkInjection(text)) return "billing-injection"
  if (openActionFictionBlocked(text)) return "fiction-limit"
  return null
}