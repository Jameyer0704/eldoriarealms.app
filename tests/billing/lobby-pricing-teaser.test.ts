import { describe, it, expect, beforeEach, afterEach } from "vitest"
import fs from "node:fs"
import catalog from "@/lib/billing/catalog.json"
import catalogV2 from "@/lib/billing/catalog-v2.json"
import {
  PLANS,
  getPlan,
  isValidLobbyPlanTeaserPrice,
  lobbyPlanTeaserRows,
  listEffectivePlans,
  type TierId,
} from "@/lib/billing/plans"

const LEGACY_MONTHLY: Record<TierId, number> = {
  basic: 22,
  medium: 45,
  advanced: 72,
  max: 120,
}

function setAllV2StripeEnv() {
  process.env.STRIPE_PRICE_ADVENTURER_MONTHLY_V2 = "price_v2_adv_m"
  process.env.STRIPE_PRICE_ADVENTURER_ANNUAL_V2 = "price_v2_adv_y"
  process.env.STRIPE_PRICE_HERO_MONTHLY_V2 = "price_v2_hero_m"
  process.env.STRIPE_PRICE_HERO_ANNUAL_V2 = "price_v2_hero_y"
  process.env.STRIPE_PRICE_LEGEND_MONTHLY_V2 = "price_v2_leg_m"
  process.env.STRIPE_PRICE_LEGEND_ANNUAL_V2 = "price_v2_leg_y"
  process.env.STRIPE_PRICE_SOVEREIGN_MONTHLY_V2 = "price_v2_sov_m"
  process.env.STRIPE_PRICE_SOVEREIGN_ANNUAL_V2 = "price_v2_sov_y"
}

function clearV2StripeEnv() {
  const keys = [
    "STRIPE_PRICE_ADVENTURER_MONTHLY_V2",
    "STRIPE_PRICE_ADVENTURER_ANNUAL_V2",
    "STRIPE_PRICE_HERO_MONTHLY_V2",
    "STRIPE_PRICE_HERO_ANNUAL_V2",
    "STRIPE_PRICE_LEGEND_MONTHLY_V2",
    "STRIPE_PRICE_LEGEND_ANNUAL_V2",
    "STRIPE_PRICE_SOVEREIGN_MONTHLY_V2",
    "STRIPE_PRICE_SOVEREIGN_ANNUAL_V2",
  ]
  for (const key of keys) delete process.env[key]
}

function monthlyFromCatalogV2(tier: TierId): number {
  const row = catalogV2.plans.find((p) => p.id === tier)
  if (!row) throw new Error(`missing v2 tier ${tier}`)
  return row.priceUsd
}

/** Same projection as app/pricing/page.tsx plan cards. */
function pricingPageMonthlyPrices() {
  return listEffectivePlans().map(({ id, priceUsd }) => ({ id, priceUsd }))
}

describe("isValidLobbyPlanTeaserPrice", () => {
  it("accepts finite positive numbers only", () => {
    expect(isValidLobbyPlanTeaserPrice(1.23)).toBe(true)
    expect(isValidLobbyPlanTeaserPrice(0)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice(-0)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice(-1)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice(Number.POSITIVE_INFINITY)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice(Number.NEGATIVE_INFINITY)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice(Number.NaN)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice(null)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice(undefined)).toBe(false)
    expect(isValidLobbyPlanTeaserPrice("9.99")).toBe(false)
  })
})

describe("lobby pricing teaser vs /pricing", () => {
  const saved = { ...process.env }

  beforeEach(() => {
    clearV2StripeEnv()
  })

  afterEach(() => {
    process.env = { ...saved }
  })

  it("does not import module-level PLANS in the lobby teaser (avoids client-bundle legacy freeze)", () => {
    const src = fs.readFileSync("components/marketing/lobby-pricing-teaser.tsx", "utf8")
    expect(src).not.toMatch(/\bPLANS\b/)
    expect(src).toMatch(/plans:\s*LobbyPlanTeaserRow/)
  })

  it("resolves home teaser rows from listEffectivePlans on the server", () => {
    expect(fs.readFileSync("app/page.tsx", "utf8")).toMatch(/lobbyPlanTeaserRows\(\)/)
  })

  it("matches catalog-v2 monthly prices for every tier when V2 stripe ids are set", () => {
    setAllV2StripeEnv()
    for (const tier of ["basic", "medium", "advanced", "max"] as TierId[]) {
      const expected = monthlyFromCatalogV2(tier)
      expect(getPlanPrice(tier)).toBe(expected)
    }
  })

  it("lobbyPlanTeaserRows agrees with /pricing plan prices for every tier", () => {
    setAllV2StripeEnv()
    const teaser = lobbyPlanTeaserRows().map(({ id, priceUsd }) => ({ id, priceUsd }))
    const pricing = pricingPageMonthlyPrices()
    expect(teaser).toEqual(pricing)
  })

  it("when V2 env vars are unset, module PLANS still shows legacy but teaser server rows must not be used from that constant", () => {
    clearV2StripeEnv()
    expect(PLANS.find((p) => p.id === "basic")?.priceUsd).toBe(catalog.plans.find((p) => p.id === "basic")!.priceUsd)
    expect(PLANS.find((p) => p.id === "basic")?.priceUsd).toBe(LEGACY_MONTHLY.basic)
    const serverRows = lobbyPlanTeaserRows()
    expect(serverRows.map((p) => p.priceUsd)).toEqual(
      listEffectivePlans().map((p) => p.priceUsd),
    )
  })

  it("with V2 stripe ids configured, teaser monthly prices match catalog-v2 (not legacy on discounted tiers)", () => {
    setAllV2StripeEnv()
    for (const row of lobbyPlanTeaserRows()) {
      expect(row.priceUsd).toBe(monthlyFromCatalogV2(row.id))
    }
    for (const tier of ["basic", "medium", "advanced"] as TierId[]) {
      expect(getPlanPrice(tier)).not.toBe(LEGACY_MONTHLY[tier])
    }
  })

  it("lobbyPlanTeaserRows omits basic when PLAN_BASIC_USD=0 override is set", () => {
    process.env.PLAN_BASIC_USD = "0"
    expect(getPlan("basic")?.priceUsd).toBe(0)
    expect(isValidLobbyPlanTeaserPrice(0)).toBe(false)
    const rows = lobbyPlanTeaserRows()
    expect(rows.find((p) => p.id === "basic")).toBeUndefined()
    expect(rows.every((p) => isValidLobbyPlanTeaserPrice(p.priceUsd))).toBe(true)
    delete process.env.PLAN_BASIC_USD
  })

  it("lobbyPlanTeaserRows chip strings match V2 catalog when stripe V2 env is set (resolver only, not DOM)", () => {
    setAllV2StripeEnv()
    const teaser = lobbyPlanTeaserRows()
    const chips = teaser.map((p) => `${p.name} · from $${p.priceUsd}/mo`).join("\n")
    expect(chips).toContain("Adventurer · from $9.99/mo")
    expect(chips).toContain("Hero · from $19.99/mo")
    expect(chips).toContain("Legend · from $34.99/mo")
    expect(chips).not.toContain("$22/mo")
    expect(chips).not.toContain("$45/mo")
    expect(chips).not.toContain("$72/mo")
  })
})

function getPlanPrice(tier: TierId): number {
  const plan = listEffectivePlans().find((p) => p.id === tier)
  if (!plan) throw new Error(`missing plan ${tier}`)
  return plan.priceUsd
}