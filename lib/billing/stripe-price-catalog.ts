import type { BillingInterval } from "./plan-ids"
import type { TierId } from "./plans"
import catalogV2 from "./catalog-v2.json"
import type { KeepsakePackId } from "./cosmetics"

const V2_PLAN_ENV: Record<TierId, Record<BillingInterval, string>> = {
  basic: {
    month: "STRIPE_PRICE_ADVENTURER_MONTHLY_V2",
    year: "STRIPE_PRICE_ADVENTURER_ANNUAL_V2",
  },
  medium: {
    month: "STRIPE_PRICE_HERO_MONTHLY_V2",
    year: "STRIPE_PRICE_HERO_ANNUAL_V2",
  },
  advanced: {
    month: "STRIPE_PRICE_LEGEND_MONTHLY_V2",
    year: "STRIPE_PRICE_LEGEND_ANNUAL_V2",
  },
  max: {
    month: "STRIPE_PRICE_SOVEREIGN_MONTHLY_V2",
    year: "STRIPE_PRICE_SOVEREIGN_ANNUAL_V2",
  },
}

const LEGACY_PLAN_ENV: Record<TierId, Record<BillingInterval, string>> = {
  basic: { month: "STRIPE_PRICE_BASIC", year: "STRIPE_PRICE_BASIC_ANNUAL" },
  medium: { month: "STRIPE_PRICE_MEDIUM", year: "STRIPE_PRICE_MEDIUM_ANNUAL" },
  advanced: { month: "STRIPE_PRICE_ADVANCED", year: "STRIPE_PRICE_ADVANCED_ANNUAL" },
  max: { month: "STRIPE_PRICE_MAX", year: "STRIPE_PRICE_MAX_ANNUAL" },
}

const KEEPSAKE_ENV: Record<KeepsakePackId, string> = {
  portrait_styles: "STRIPE_PRICE_KEEPSAKE_PORTRAIT_STYLES_V2",
  journal_themes: "STRIPE_PRICE_KEEPSAKE_JOURNAL_THEMES_V2",
  hero_outfits: "STRIPE_PRICE_KEEPSAKE_HERO_OUTFITS_V2",
  keepsake_bundle: "STRIPE_PRICE_KEEPSAKE_BUNDLE_V2",
}

export function readEnvPriceId(name: string): string {
  return process.env[name]?.trim() ?? ""
}

export function stripePriceIdV2(tier: TierId, interval: BillingInterval): string {
  return readEnvPriceId(V2_PLAN_ENV[tier][interval])
}

export function stripePriceIdLegacy(tier: TierId, interval: BillingInterval): string {
  return readEnvPriceId(LEGACY_PLAN_ENV[tier][interval])
}

export function effectiveStripePriceId(tier: TierId, interval: BillingInterval): string {
  const v2 = stripePriceIdV2(tier, interval)
  if (v2) return v2
  return stripePriceIdLegacy(tier, interval)
}

export function isCatalogV2ForTier(tier: TierId, interval: BillingInterval): boolean {
  return stripePriceIdV2(tier, interval).length > 0
}

export function turnPackPriceIdV2(): string {
  return readEnvPriceId("STRIPE_PRICE_TORCHLIGHT_V2")
}

export function turnPackPriceIdLegacy(): string {
  return readEnvPriceId("STRIPE_PRICE_TURN_PACK")
}

export function effectiveTurnPackPriceId(): string {
  const v2 = turnPackPriceIdV2()
  if (v2) return v2
  return turnPackPriceIdLegacy()
}

export function keepsakePackPriceId(id: KeepsakePackId): string {
  return readEnvPriceId(KEEPSAKE_ENV[id])
}

export function listConfiguredKeepsakePacks(): KeepsakePackId[] {
  return (catalogV2.keepsakePacks.map((p) => p.id) as KeepsakePackId[]).filter(
    (id) => keepsakePackPriceId(id).length > 0,
  )
}

/**
 * Every live Stripe price the webhook plugin must recognize.
 * The effective id is first for each plan name so checkout charges the V2
 * price when that env var is set, and the legacy id stays registered so an
 * existing subscription still maps to the same plan.
 */
export function subscriptionPriceBindings(): { name: string; priceId: string }[] {
  const tiers: TierId[] = ["basic", "medium", "advanced", "max"]
  const intervals: BillingInterval[] = ["month", "year"]
  const out: { name: string; priceId: string }[] = []
  const seen = new Set<string>()
  for (const tier of tiers) {
    for (const interval of intervals) {
      const name = interval === "year" ? `${tier}_annual` : tier
      const ids = [
        effectiveStripePriceId(tier, interval),
        stripePriceIdV2(tier, interval),
        stripePriceIdLegacy(tier, interval),
      ]
      for (const priceId of ids) {
        const key = `${name}:${priceId}`
        if (!priceId || seen.has(key)) continue
        seen.add(key)
        out.push({ name, priceId })
      }
    }
  }
  return out
}

/** Map any configured Stripe price id (legacy or V2) to a subscription tier. */
export function tierIdFromStripePriceId(priceId: string): TierId | null {
  if (!priceId) return null
  for (const tier of Object.keys(V2_PLAN_ENV) as TierId[]) {
    for (const interval of ["month", "year"] as const) {
      const candidates = [stripePriceIdV2(tier, interval), stripePriceIdLegacy(tier, interval)].filter(
        Boolean,
      )
      if (candidates.includes(priceId)) return tier
    }
  }
  return null
}

export function catalogUsesV2Pricing(): boolean {
  return (Object.keys(V2_PLAN_ENV) as TierId[]).some(
    (tier) => stripePriceIdV2(tier, "month").length > 0 || stripePriceIdV2(tier, "year").length > 0,
  )
}