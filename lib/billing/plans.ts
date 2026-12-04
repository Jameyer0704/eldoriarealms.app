// Subscription tiers. Price IDs are created by scripts/create-stripe-products.mjs
// (idempotent, keyed by lookup_key) and can be overridden via env without a deploy.
// This module must stay importable from client components: no server-only imports.

export type TierId = "basic" | "medium" | "advanced" | "max"
export type Tier = TierId | "free"

export interface Plan {
  id: TierId
  name: string
  priceUsd: number
  /** Stripe Price id (live mode). Env override wins on the server. */
  priceId: string
  /** AI DM turns per calendar month; null = unlimited. */
  aiTurnsPerMonth: number | null
  blurb: string
  perks: string[]
}

/** Monthly AI turns for signed-in users with no subscription (and guests). */
export const FREE_TIER_AI_TURNS = 25

export const PLANS: Plan[] = [
  {
    id: "basic",
    name: "Adventurer",
    priceUsd: 9,
    priceId: process.env.STRIPE_PRICE_BASIC ?? "price_1Tgcj12Isw9p0QaBzKidYugU",
    aiTurnsPerMonth: 500,
    blurb: "For the casual hero",
    perks: ["500 AI DM turns / month", "Solo & multiplayer games", "Mature content mode"],
  },
  {
    id: "medium",
    name: "Hero",
    priceUsd: 20,
    priceId: process.env.STRIPE_PRICE_MEDIUM ?? "price_1Tgcj22Isw9p0QaBRybNorKC",
    aiTurnsPerMonth: 1500,
    blurb: "For regular campaigns",
    perks: ["1,500 AI DM turns / month", "Solo & multiplayer games", "Mature content mode", "Scene image generation"],
  },
  {
    id: "advanced",
    name: "Legend",
    priceUsd: 30,
    priceId: process.env.STRIPE_PRICE_ADVANCED ?? "price_1Tgcj22Isw9p0QaB4oLWbuQn",
    aiTurnsPerMonth: 4000,
    blurb: "For dedicated parties",
    perks: ["4,000 AI DM turns / month", "Everything in Hero", "Voice narration (TTS)"],
  },
  {
    id: "max",
    name: "Demigod",
    priceUsd: 100,
    priceId: process.env.STRIPE_PRICE_MAX ?? "price_1Tgcj32Isw9p0QaBkOxUQJnt",
    aiTurnsPerMonth: null,
    blurb: "No limits. None.",
    perks: ["Unlimited AI DM turns", "Everything in Legend", "Priority access to new features"],
  },
]

export function getPlan(id: string): Plan | undefined {
  return PLANS.find((p) => p.id === id)
}

// --- Tier-gated features (mirrors the perks lists above) ---------------------

export type TierFeature = "mature" | "images" | "tts"

const TIER_RANK: Record<Tier, number> = { free: 0, basic: 1, medium: 2, advanced: 3, max: 4 }

const FEATURE_MIN_TIER: Record<TierFeature, Tier> = {
  // Mature narration is age-gated (attested 21+), not paywalled. Images and
  // voice stay on paid tiers.
  mature: "free",
  images: "medium", // "Scene image generation" ships with Hero
  tts: "advanced", // "Voice narration (TTS)" ships with Legend
}

/** Whether a tier includes a gated feature (higher tiers inherit lower perks). */
export function tierHasFeature(tier: Tier, feature: TierFeature): boolean {
  return TIER_RANK[tier] >= TIER_RANK[FEATURE_MIN_TIER[feature]]
}

/** Monthly AI-turn limit for a tier; Infinity = unlimited. */
export function aiTurnLimit(tier: Tier): number {
  if (tier === "free") return FREE_TIER_AI_TURNS
  const plan = getPlan(tier)
  if (!plan) return FREE_TIER_AI_TURNS
  return plan.aiTurnsPerMonth ?? Number.POSITIVE_INFINITY
}

/** Start of the current calendar month in UTC (quota window). */
export function monthStartUtc(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
}

/**
 * Pick the effective tier from subscription rows: highest-priced plan whose
 * status is active or trialing.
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
