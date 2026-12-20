// Subscription catalog. Amounts and allowances default from catalog.json and can
// be overridden with env vars (no code change). Stripe Price ids are NOT in
// this module — they live in lib/billing/stripe-prices.ts (server-only) so a
// test-mode key is never paired with a baked-in live price id.
//
// Worst-case margin math: lib/billing/cost.ts (3× net after Stripe fees vs max
// turns + images + portraits + summaries at catalog limits).
// Annual list price = 10× monthly (~2 months free); quota still refills monthly.
//
// This module must stay importable from client components: no server-only imports.

import catalog from "./catalog.json"
import catalogV2 from "./catalog-v2.json"
import { annualListPriceUsd, priceMeetsMargin, worstCaseMonthlyAiUsd } from "./cost"
import type { TierLimitProfile } from "./tier-limits"
import { tierIdFromSubscriptionPlan } from "./plan-ids"
import { tierLimitsForCatalog } from "./tier-limits"
import { isCatalogV2ForTier, readEnvPriceId } from "./stripe-price-catalog"

export type TierId = "basic" | "medium" | "advanced" | "max"
export type Tier = TierId | "free"

export interface Plan {
  id: TierId
  name: string
  priceUsd: number
  /** Billed yearly at ~2 months free (10× monthly). */
  annualPriceUsd: number
  featured: boolean
  /** AI quota units per calendar month (same for monthly and annual billing). */
  aiTurnsPerMonth: number
  blurb: string
  perks: string[]
  limits: TierLimitProfile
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

export const FEATURED_PLAN_ID: TierId =
  (catalog.plans.find((p) => p.featured)?.id as TierId | undefined) ?? "medium"

type CatalogPlanRow = (typeof catalog.plans)[number]

function limitsFromRow(plan: CatalogPlanRow): TierLimitProfile {
  return {
    aiTurnsPerMonth: plan.aiTurnsPerMonth,
    sceneImagesPerMonth: plan.sceneImagesPerMonth,
    portraitsPerMonth: plan.portraitsPerMonth,
    savedAdventures: plan.savedAdventures,
    characterSlots: plan.characterSlots,
    storyMemoryChars: plan.storyMemoryChars,
    turnRolloverPercent: plan.turnRolloverPercent,
    priorityDm: plan.priorityDm,
    premiumNarratorVoices: plan.premiumNarratorVoices,
    exclusiveArchetypes: plan.exclusiveArchetypes,
    portraitStyleCount: plan.portraitStyleCount,
  }
}

function buildEffectivePlan(tier: TierId): Plan | undefined {
  const legacy = catalog.plans.find((p) => p.id === tier)
  const v2 = catalogV2.plans.find((p) => p.id === tier)
  if (!legacy) return undefined
  const env = PLAN_ENV[tier]
  const monthlyV2 = Boolean(v2) && isCatalogV2ForTier(tier, "month")
  const annualV2 = Boolean(v2) && isCatalogV2ForTier(tier, "year")
  const legacyMonthly = envNumber(env.usd, legacy.priceUsd)
  const source = monthlyV2 && v2 ? v2 : legacy
  const priceUsd = monthlyV2 && v2 ? v2.priceUsd : legacyMonthly
  const aiTurnsPerMonth = monthlyV2 && v2 ? v2.aiTurnsPerMonth : envInt(env.turns, legacy.aiTurnsPerMonth)
  const annualPriceUsd = annualV2 && v2 ? v2.annualPriceUsd : annualListPriceUsd(legacyMonthly)
  const limits = monthlyV2 ? limitsFromRow(source as CatalogPlanRow) : tierLimitsForCatalog(tier)
  return {
    id: tier,
    name: source.name,
    priceUsd,
    annualPriceUsd,
    featured: !!source.featured,
    aiTurnsPerMonth,
    blurb: source.blurb,
    perks: [...source.perks],
    limits: { ...limits, aiTurnsPerMonth },
  }
}

export function listEffectivePlans(): Plan[] {
  return (["basic", "medium", "advanced", "max"] as TierId[])
    .map((id) => buildEffectivePlan(id))
    .filter((p): p is Plan => p != null)
}

/** Serializable rows for the signed-in lobby pricing teaser (resolve on the server). */
export type LobbyPlanTeaserRow = Pick<Plan, "id" | "name" | "priceUsd" | "featured">

/**
 * Lobby chips only render for finite, strictly positive monthly prices.
 * Zero and negative values are hidden even when `envNumber` accepts `PLAN_*_USD=0`
 * (or other non-positive overrides) for resolver/catalog math elsewhere.
 */
export function isValidLobbyPlanTeaserPrice(priceUsd: unknown): priceUsd is number {
  return typeof priceUsd === "number" && Number.isFinite(priceUsd) && priceUsd > 0
}

export function lobbyPlanTeaserRows(): LobbyPlanTeaserRow[] {
  return listEffectivePlans()
    .map(({ id, name, priceUsd, featured }) => ({
      id,
      name,
      priceUsd,
      featured,
    }))
    .filter((row) => isValidLobbyPlanTeaserPrice(row.priceUsd))
}

/**
 * @deprecated Prefer listEffectivePlans() on the server (or lobbyPlanTeaserRows passed as props).
 * In client bundles this is fixed at module load — Stripe V2 env vars are not available there,
 * so prices can fall back to legacy catalog.json while /pricing shows catalog-v2.
 */
export const PLANS: Plan[] = listEffectivePlans()

export function getEffectiveTurnPack(): TurnPack {
  const v2 = readEnvPriceId("STRIPE_PRICE_TORCHLIGHT_V2").length > 0
  const pack = v2 ? catalogV2.turnPack : catalog.turnPack
  if (v2) {
    return {
      name: pack.name,
      turns: pack.turns,
      priceUsd: pack.priceUsd,
      blurb: pack.blurb,
    }
  }
  return {
    name: pack.name,
    turns: envInt("TURN_PACK_TURNS", pack.turns),
    priceUsd: envNumber("TURN_PACK_USD", pack.priceUsd),
    blurb: pack.blurb,
  }
}

export const TURN_PACK: TurnPack = getEffectiveTurnPack()

for (const plan of PLANS) {
  const worst = {
    aiTurnsPerMonth: plan.aiTurnsPerMonth,
    sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
    portraitsPerMonth: plan.limits.portraitsPerMonth,
  }
  if (!priceMeetsMargin(plan.priceUsd, worst)) {
    console.warn(
      `[billing] ${plan.name} ($${plan.priceUsd} / ${plan.aiTurnsPerMonth} turns, ${plan.limits.sceneImagesPerMonth} images) is below the ${3}× worst-case AI floor. Raise price or lower caps.`,
    )
  }
}
if (
  !priceMeetsMargin(TURN_PACK.priceUsd, {
    aiTurnsPerMonth: TURN_PACK.turns,
    sceneImagesPerMonth: 0,
    portraitsPerMonth: 0,
  })
) {
  console.warn(`[billing] ${TURN_PACK.name} ($${TURN_PACK.priceUsd}) is below the worst-case AI floor.`)
}

export function getPlan(id: string): Plan | undefined {
  const tier = tierIdFromSubscriptionPlan(id) ?? (id as TierId)
  return buildEffectivePlan(tier)
}

// --- Tier-gated features ------------------------------------------------------

export type TierFeature =
  | "images"
  | "tts"
  | "premium_narrator"
  | "exclusive_archetypes"
  | "priority_dm"

const TIER_RANK: Record<Tier, number> = { free: 0, basic: 1, medium: 2, advanced: 3, max: 4 }

const FEATURE_MIN_TIER: Record<TierFeature, Tier> = {
  images: "medium",
  tts: "advanced",
  premium_narrator: "advanced",
  exclusive_archetypes: "medium",
  priority_dm: "max",
}

export function tierHasFeature(tier: Tier, feature: TierFeature): boolean {
  return TIER_RANK[tier] >= TIER_RANK[FEATURE_MIN_TIER[feature]]
}

export function aiTurnLimit(tier: Tier): number {
  if (tier === "free") return FREE_DAILY_AI_TURNS
  const plan = getPlan(tier)
  if (!plan) return FREE_DAILY_AI_TURNS
  return plan.aiTurnsPerMonth
}

export function monthStartUtc(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
}

export function resolveTier(rows: Array<{ plan: string; status: string }>): Tier {
  const active = rows.filter((r) => r.status === "active" || r.status === "trialing")
  let best: Tier = "free"
  let bestPrice = -1
  for (const row of active) {
    const tierId = tierIdFromSubscriptionPlan(row.plan)
    const plan = tierId ? getPlan(tierId) : undefined
    if (plan && plan.priceUsd > bestPrice) {
      best = plan.id
      bestPrice = plan.priceUsd
    }
  }
  return best
}

/** For pricing UI / tests. */
export function worstCaseAiUsdForTier(tierId: TierId): number {
  const plan = getPlan(tierId)
  if (!plan) return 0
  return worstCaseMonthlyAiUsd({
    aiTurnsPerMonth: plan.aiTurnsPerMonth,
    sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
    portraitsPerMonth: plan.limits.portraitsPerMonth,
  })
}