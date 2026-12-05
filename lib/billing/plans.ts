// Subscription catalog. Amounts and allowances default from catalog.json and can
// be overridden with env vars (no code change). Stripe Price ids are NOT in
// this module — they live in lib/billing/stripe-prices.ts (server-only) so a
// test-mode key is never paired with a baked-in live price id.
// This module must stay importable from client components: no server-only imports.

import catalog from "./catalog.json"
import { allowanceStaysAboveCost } from "./cost"

export type TierId = "basic" | "medium" | "advanced" | "max"
export type Tier = TierId | "free"

export interface Plan {
  id: TierId
  name: string
  priceUsd: number
  /** AI quota units per calendar month. Every plan is capped so cost stays bounded. */
  aiTurnsPerMonth: number
  blurb: string
  perks: string[]
}

export interface TurnPack {
  name: string
  turns: number
  priceUsd: number
  blurb: string
}

function envNumber(name: string, fallback: number): number {
  const raw = process.env[name]
  if (raw == null || raw.trim() === "") return fallback
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return fallback
  return n
}

function envInt(name: string, fallback: number): number {
  const n = envNumber(name, fallback)
  if (!Number.isInteger(n)) return fallback
  return n
}

const PLAN_ENV: Record<TierId, { usd: string; turns: string }> = {
  basic: { usd: "PLAN_BASIC_USD", turns: "PLAN_BASIC_TURNS" },
  medium: { usd: "PLAN_MEDIUM_USD", turns: "PLAN_MEDIUM_TURNS" },
  advanced: { usd: "PLAN_ADVANCED_USD", turns: "PLAN_ADVANCED_TURNS" },
  max: { usd: "PLAN_MAX_USD", turns: "PLAN_MAX_TURNS" },
}

/** AI turns for signed-in users with no subscription, and for guests, per UTC day. */
export const FREE_DAILY_AI_TURNS = envInt("FREE_DAILY_AI_TURNS", catalog.freeDailyTurns)

/** @deprecated Use FREE_DAILY_AI_TURNS. Kept so older imports keep compiling. */
export const FREE_TIER_AI_TURNS = FREE_DAILY_AI_TURNS

export const PLANS: Plan[] = catalog.plans.map((plan) => {
  const id = plan.id as TierId
  const env = PLAN_ENV[id]
  return {
    id,
    name: plan.name,
    priceUsd: envNumber(env.usd, plan.priceUsd),
    aiTurnsPerMonth: envInt(env.turns, plan.aiTurnsPerMonth),
    blurb: plan.blurb,
    perks: plan.perks,
  }
})

export const TURN_PACK: TurnPack = {
  name: catalog.turnPack.name,
  turns: envInt("TURN_PACK_TURNS", catalog.turnPack.turns),
  priceUsd: envNumber("TURN_PACK_USD", catalog.turnPack.priceUsd),
  blurb: catalog.turnPack.blurb,
}

for (const plan of PLANS) {
  if (!allowanceStaysAboveCost(plan.priceUsd, plan.aiTurnsPerMonth)) {
    console.warn(
      `[billing] ${plan.name} ($${plan.priceUsd} / ${plan.aiTurnsPerMonth} turns) is below the estimated xAI cost at full usage. Raise the price or lower the allowance before charging customers.`,
    )
  }
}
if (!allowanceStaysAboveCost(TURN_PACK.priceUsd, TURN_PACK.turns)) {
  console.warn(
    `[billing] ${TURN_PACK.name} ($${TURN_PACK.priceUsd} / ${TURN_PACK.turns} turns) is below the estimated xAI cost.`,
  )
}

export function getPlan(id: string): Plan | undefined {
  return PLANS.find((p) => p.id === id)
}

// --- Tier-gated features (mirrors the perks lists above) ---------------------

export type TierFeature = "mature" | "images" | "tts"

const TIER_RANK: Record<Tier, number> = { free: 0, basic: 1, medium: 2, advanced: 3, max: 4 }

const FEATURE_MIN_TIER: Record<TierFeature, Tier> = {
  // Mature narration is age-gated (attested 21+), not sold. Stripe's
  // restricted-businesses list prohibits selling adult content, including
  // AI-generated media made for sexual gratification. Images and voice are
  // the paid features.
  mature: "free",
  images: "medium",
  tts: "advanced",
}

/** Whether a tier includes a gated feature (higher tiers inherit lower perks). */
export function tierHasFeature(tier: Tier, feature: TierFeature): boolean {
  return TIER_RANK[tier] >= TIER_RANK[FEATURE_MIN_TIER[feature]]
}

/** Quota units included for a tier. Free is a daily allowance; paid is monthly. */
export function aiTurnLimit(tier: Tier): number {
  if (tier === "free") return FREE_DAILY_AI_TURNS
  const plan = getPlan(tier)
  if (!plan) return FREE_DAILY_AI_TURNS
  return plan.aiTurnsPerMonth
}

/** Start of the current calendar month in UTC (paid quota window). */
export function monthStartUtc(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
}

/**
 * Pick the effective tier from subscription rows: highest-priced plan whose
 * status is active or trialing. Canceled and incomplete rows do not grant access.
 */
export function resolveTier(rows: Array<{ plan: string; status: string }>): Tier {
  const active = rows.filter((r) => r.status === "active" || r.status === "trialing")
  let best: Tier = "free"
  let bestPrice = -1
  for (const row of active) {
    const plan = getPlan(row.plan)
    if (plan && plan.priceUsd > bestPrice) {
      best = plan.id
      bestPrice = plan.priceUsd
    }
  }
  return best
}
