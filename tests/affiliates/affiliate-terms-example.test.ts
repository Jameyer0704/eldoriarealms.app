import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { DEFAULT_COMMISSION_RATE_BPS } from "@/lib/affiliates/constants"
import { affiliateHeroCommissionExample } from "@/lib/affiliates/hero-commission-example"
import { worstCaseMonthlyAiUsd } from "@/lib/billing/cost"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import { getPlan } from "@/lib/billing/plans"

const V2_KEYS = [
  "STRIPE_PRICE_ADVENTURER_MONTHLY_V2",
  "STRIPE_PRICE_ADVENTURER_ANNUAL_V2",
  "STRIPE_PRICE_HERO_MONTHLY_V2",
  "STRIPE_PRICE_HERO_ANNUAL_V2",
  "STRIPE_PRICE_LEGEND_MONTHLY_V2",
  "STRIPE_PRICE_LEGEND_ANNUAL_V2",
  "STRIPE_PRICE_SOVEREIGN_MONTHLY_V2",
  "STRIPE_PRICE_SOVEREIGN_ANNUAL_V2",
] as const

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
  for (const key of V2_KEYS) delete process.env[key]
}

describe("affiliate terms Hero commission example", () => {
  const saved = { ...process.env }

  beforeEach(() => {
    clearV2StripeEnv()
  })

  afterEach(() => {
    process.env = { ...saved }
  })

  it("derives the paid amount from the live Hero monthly price", () => {
    setAllV2StripeEnv()
    const hero = getPlan("medium")
    expect(hero?.name).toBe("Hero")
    expect(hero?.priceUsd).toBe(19.99)

    const example = affiliateHeroCommissionExample()
    expect(example.planId).toBe("medium")
    expect(example.planName).toBe("Hero")
    expect(example.paidUsd).toBe(hero!.priceUsd)
    expect(example.paidUsd).not.toBe(45)
    expect(example.paidLabel).toBe("$19.99")
  })

  it("derives processing, AI cost, net profit, and the 25% share from that price", () => {
    setAllV2StripeEnv()
    const hero = getPlan("medium")!
    const priceCents = Math.round(hero.priceUsd * 100)
    const feeCents = estimateStripeFeeCents(priceCents)
    const aiCents = Math.round(
      worstCaseMonthlyAiUsd({
        aiTurnsPerMonth: hero.aiTurnsPerMonth,
        sceneImagesPerMonth: hero.limits.sceneImagesPerMonth,
        portraitsPerMonth: hero.limits.portraitsPerMonth,
      }) * 100,
    )
    const netCents = priceCents - feeCents - aiCents
    const shareCents = Math.floor((Math.max(0, netCents) * DEFAULT_COMMISSION_RATE_BPS) / 10000)

    const example = affiliateHeroCommissionExample()
    expect(example.processingCents).toBe(feeCents)
    expect(example.aiCostCents).toBe(aiCents)
    expect(example.netProfitCents).toBe(netCents)
    expect(example.shareCents).toBe(shareCents)
    expect(example.processingLabel).toMatch(/^\$\d+\.\d{2}$/)
    expect(example.aiCostLabel).toMatch(/^\$\d+\.\d{2}$/)
    expect(example.netProfitLabel).toMatch(/^\$\d+\.\d{2}$/)
    expect(example.shareLabel).toMatch(/^\$\d+\.\d{2}$/)
  })

  it("follows the server price source when V2 ids are unset", () => {
    clearV2StripeEnv()
    const hero = getPlan("medium")!
    const example = affiliateHeroCommissionExample()
    expect(example.paidUsd).toBe(hero.priceUsd)
    expect(example.paidLabel).toBe(`$${hero.priceUsd.toFixed(2)}`)
  })

  it("renders the derived Hero example on the affiliate terms page", () => {
    const page = readFileSync("app/affiliate-terms/page.tsx", "utf8")
    expect(page).toMatch(/affiliateHeroCommissionExample/)
    expect(page).not.toMatch(/pays \$45/)
    expect(page).not.toMatch(/\$45 in a month/)
  })
})
