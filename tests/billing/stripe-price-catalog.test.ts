import { describe, it, expect, beforeEach, afterEach } from "vitest"
import {
  effectiveStripePriceId,
  effectiveTurnPackPriceId,
  isCatalogV2ForTier,
  listConfiguredKeepsakePacks,
  subscriptionPriceBindings,
  tierIdFromStripePriceId,
} from "@/lib/billing/stripe-price-catalog"
import { getPlan, listEffectivePlans, getEffectiveTurnPack } from "@/lib/billing/plans"

const LEGACY = {
  STRIPE_PRICE_BASIC: "price_legacy_basic_m",
  STRIPE_PRICE_BASIC_ANNUAL: "price_legacy_basic_y",
  STRIPE_PRICE_MEDIUM: "price_legacy_hero_m",
  STRIPE_PRICE_TURN_PACK: "price_legacy_torch",
} as const

const V2 = {
  STRIPE_PRICE_HERO_MONTHLY_V2: "price_v2_hero_m",
  STRIPE_PRICE_TORCHLIGHT_V2: "price_v2_torch",
  STRIPE_PRICE_ADVENTURER_MONTHLY_V2: "price_v2_adv_m",
} as const

describe("stripe price catalog fallback", () => {
  const saved = { ...process.env }

  beforeEach(() => {
    for (const key of Object.keys(LEGACY)) delete process.env[key]
    for (const key of Object.keys(V2)) delete process.env[key]
  })

  afterEach(() => {
    process.env = { ...saved }
  })

  it("uses legacy price id when V2 is unset", () => {
    process.env.STRIPE_PRICE_BASIC = LEGACY.STRIPE_PRICE_BASIC
    expect(effectiveStripePriceId("basic", "month")).toBe(LEGACY.STRIPE_PRICE_BASIC)
    expect(isCatalogV2ForTier("basic", "month")).toBe(false)
    const plan = getPlan("basic")
    expect(plan?.priceUsd).toBe(22)
  })

  it("prefers V2 price id and catalog amounts when V2 monthly is set", () => {
    process.env.STRIPE_PRICE_BASIC = LEGACY.STRIPE_PRICE_BASIC
    process.env.STRIPE_PRICE_ADVENTURER_MONTHLY_V2 = V2.STRIPE_PRICE_ADVENTURER_MONTHLY_V2
    expect(effectiveStripePriceId("basic", "month")).toBe(V2.STRIPE_PRICE_ADVENTURER_MONTHLY_V2)
    expect(isCatalogV2ForTier("basic", "month")).toBe(true)
    expect(getPlan("basic")?.priceUsd).toBe(9.99)
  })

  it("maps both legacy and V2 stripe price ids to tiers", () => {
    process.env.STRIPE_PRICE_MEDIUM = LEGACY.STRIPE_PRICE_MEDIUM
    process.env.STRIPE_PRICE_HERO_MONTHLY_V2 = V2.STRIPE_PRICE_HERO_MONTHLY_V2
    expect(tierIdFromStripePriceId(LEGACY.STRIPE_PRICE_MEDIUM)).toBe("medium")
    expect(tierIdFromStripePriceId(V2.STRIPE_PRICE_HERO_MONTHLY_V2)).toBe("medium")
  })

  it("falls back turn pack price to legacy env", () => {
    process.env.STRIPE_PRICE_TURN_PACK = LEGACY.STRIPE_PRICE_TURN_PACK
    expect(effectiveTurnPackPriceId()).toBe(LEGACY.STRIPE_PRICE_TURN_PACK)
    expect(getEffectiveTurnPack().priceUsd).toBe(6)
  })

  it("uses torchlight V2 when configured", () => {
    process.env.STRIPE_PRICE_TURN_PACK = LEGACY.STRIPE_PRICE_TURN_PACK
    process.env.STRIPE_PRICE_TORCHLIGHT_V2 = V2.STRIPE_PRICE_TORCHLIGHT_V2
    expect(effectiveTurnPackPriceId()).toBe(V2.STRIPE_PRICE_TORCHLIGHT_V2)
  })

  it("lists four tiers regardless of V2", () => {
    process.env.STRIPE_PRICE_BASIC = LEGACY.STRIPE_PRICE_BASIC
    expect(listEffectivePlans()).toHaveLength(4)
  })

  it("keeps the annual display on the live price when only monthly V2 is set", () => {
    process.env.STRIPE_PRICE_BASIC = LEGACY.STRIPE_PRICE_BASIC
    process.env.STRIPE_PRICE_BASIC_ANNUAL = "price_legacy_basic_y"
    process.env.STRIPE_PRICE_ADVENTURER_MONTHLY_V2 = V2.STRIPE_PRICE_ADVENTURER_MONTHLY_V2
    const plan = getPlan("basic")
    expect(plan?.priceUsd).toBe(9.99)
    expect(plan?.annualPriceUsd).toBe(220)
    expect(effectiveStripePriceId("basic", "year")).toBe("price_legacy_basic_y")
  })

  it("uses the new catalog amounts when every V2 price id is set", () => {
    process.env.STRIPE_PRICE_ADVENTURER_MONTHLY_V2 = "price_v2_adv_m"
    process.env.STRIPE_PRICE_ADVENTURER_ANNUAL_V2 = "price_v2_adv_y"
    process.env.STRIPE_PRICE_HERO_MONTHLY_V2 = "price_v2_hero_m"
    process.env.STRIPE_PRICE_HERO_ANNUAL_V2 = "price_v2_hero_y"
    process.env.STRIPE_PRICE_LEGEND_MONTHLY_V2 = "price_v2_leg_m"
    process.env.STRIPE_PRICE_LEGEND_ANNUAL_V2 = "price_v2_leg_y"
    process.env.STRIPE_PRICE_SOVEREIGN_MONTHLY_V2 = "price_v2_sov_m"
    process.env.STRIPE_PRICE_SOVEREIGN_ANNUAL_V2 = "price_v2_sov_y"
    process.env.STRIPE_PRICE_TORCHLIGHT_V2 = "price_v2_torch"
    expect(getPlan("basic")).toMatchObject({ priceUsd: 9.99, annualPriceUsd: 99.9 })
    expect(getPlan("medium")).toMatchObject({ priceUsd: 19.99, annualPriceUsd: 199.9 })
    expect(getPlan("advanced")).toMatchObject({ priceUsd: 34.99, annualPriceUsd: 349.9 })
    expect(getPlan("max")).toMatchObject({ priceUsd: 120, annualPriceUsd: 1200 })
    expect(getEffectiveTurnPack().priceUsd).toBe(6)
  })

  it("hides keepsakes until their V2 price ids are set", () => {
    expect(listConfiguredKeepsakePacks()).toEqual([])
    process.env.STRIPE_PRICE_KEEPSAKE_PORTRAIT_STYLES_V2 = "price_ks_1"
    process.env.STRIPE_PRICE_KEEPSAKE_JOURNAL_THEMES_V2 = "price_ks_2"
    process.env.STRIPE_PRICE_KEEPSAKE_HERO_OUTFITS_V2 = "price_ks_3"
    process.env.STRIPE_PRICE_KEEPSAKE_BUNDLE_V2 = "price_ks_4"
    expect(listConfiguredKeepsakePacks()).toEqual([
      "portrait_styles",
      "journal_themes",
      "hero_outfits",
      "keepsake_bundle",
    ])
  })

  it("registers the effective price before the legacy price for the same plan", () => {
    process.env.STRIPE_PRICE_BASIC = LEGACY.STRIPE_PRICE_BASIC
    process.env.STRIPE_PRICE_ADVENTURER_MONTHLY_V2 = V2.STRIPE_PRICE_ADVENTURER_MONTHLY_V2
    const bindings = subscriptionPriceBindings().filter((row) => row.name === "basic")
    expect(bindings.map((row) => row.priceId)).toEqual([
      V2.STRIPE_PRICE_ADVENTURER_MONTHLY_V2,
      LEGACY.STRIPE_PRICE_BASIC,
    ])
  })
})