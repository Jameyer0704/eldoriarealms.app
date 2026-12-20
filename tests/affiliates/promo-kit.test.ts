import { describe, expect, it } from "vitest"
import { DEFAULT_COMMISSION_RATE_BPS } from "@/lib/affiliates/constants"
import {
  AFFILIATE_PROMO_DISCLOSURE,
  buildAffiliatePromoTemplates,
  estimateMonthlyAffiliateEarnings,
} from "@/lib/affiliates/promo-kit"
import { worstCaseMonthlyAiUsd } from "@/lib/billing/cost"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import { getPlan } from "@/lib/billing/plans"

const banned = /mature|adult|nsfw|18\+|21\+/i
const url = "https://eldoria.app/r/mira-1"

function expectedPerSubscriber(planId: "basic" | "medium" | "advanced" | "max"): number {
  const plan = getPlan(planId)!
  const priceCents = Math.round(plan.priceUsd * 100)
  const aiCents = Math.round(
    worstCaseMonthlyAiUsd({
      aiTurnsPerMonth: plan.aiTurnsPerMonth,
      sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
      portraitsPerMonth: plan.limits.portraitsPerMonth,
    }) * 100,
  )
  const net = priceCents - estimateStripeFeeCents(priceCents) - aiCents
  return Math.floor((Math.max(0, net) * DEFAULT_COMMISSION_RATE_BPS) / 10000)
}

describe("affiliate promo kit", () => {
  it("builds four PG-13 templates with the exact referral url", () => {
    const templates = buildAffiliatePromoTemplates(`  ${url}  `)
    expect(templates.map((t) => t.id)).toEqual(["x", "tiktok", "community", "youtube"])
    expect(templates.map((t) => t.label)).toEqual([
      "X / Twitter",
      "TikTok / Reels",
      "Discord / Reddit",
      "YouTube description",
    ])
    for (const template of templates) {
      expect(template.text.split(url).length - 1).toBe(1)
      expect(template.text).toContain(AFFILIATE_PROMO_DISCLOSURE)
      expect(template.text).not.toMatch(banned)
      expect(template.text).not.toMatch(/\$\d/)
    }
    expect(AFFILIATE_PROMO_DISCLOSURE).toBe(
      "I earn a commission if you subscribe to Eldoria through my link.",
    )
  })

  it("does not invent a referral code when the url is empty", () => {
    const templates = buildAffiliatePromoTemplates("   ")
    expect(templates).toHaveLength(4)
    expect(templates.map((template) => template.text).join("\n")).not.toMatch(/\/r\/[a-z0-9]/)
  })

  it("estimates 25% of net after fees and full-allowance AI cost", () => {
    expect(getPlan("basic")!.priceUsd).toBe(22)
    expect(getPlan("basic")!.name).toBe("Adventurer")
    expect(getPlan("medium")!.priceUsd).toBe(45)
    expect(getPlan("advanced")!.priceUsd).toBe(72)
    expect(getPlan("max")!.priceUsd).toBe(120)
    expect(estimateMonthlyAffiliateEarnings(1, "basic")).toMatchObject({
      planId: "basic",
      planName: "Adventurer",
      subscribers: 1,
      priceCents: 2200,
      commissionCents: 455,
      rateBps: 2500,
    })
    expect(estimateMonthlyAffiliateEarnings(1, "medium").commissionCents).toBe(900)
    expect(estimateMonthlyAffiliateEarnings(1, "advanced").commissionCents).toBe(1435)
    expect(estimateMonthlyAffiliateEarnings(1, "max").commissionCents).toBe(2430)
    expect(estimateMonthlyAffiliateEarnings(2, "basic").commissionCents).toBe(910)
    expect(estimateMonthlyAffiliateEarnings(1, "basic").commissionCents).toBe(expectedPerSubscriber("basic"))
    expect(estimateMonthlyAffiliateEarnings(1, "medium").commissionCents).toBe(expectedPerSubscriber("medium"))
    const one = estimateMonthlyAffiliateEarnings(1, "hero" as string)
    expect(one.planId).toBeNull()
    expect(one.commissionCents).toBe(0)
  })

  it("uses supplied server plan rows instead of the module catalog", () => {
    const serverHero = {
      id: "medium" as const,
      name: "Hero",
      priceUsd: 19.99,
      aiTurnsPerMonth: 450,
      limits: getPlan("medium")!.limits,
    }
    const fromServer = estimateMonthlyAffiliateEarnings(1, "medium", [serverHero])
    expect(fromServer.priceCents).toBe(1999)
    expect(fromServer.planName).toBe("Hero")
    expect(estimateMonthlyAffiliateEarnings(1, "medium", []).commissionCents).toBe(0)
  })

  it("rejects annual ids, junk counts, and the subscriber cap", () => {
    expect(estimateMonthlyAffiliateEarnings(3, "basic_annual").commissionCents).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(0, "medium").commissionCents).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(-4, "medium").subscribers).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(Number.NaN, "medium").subscribers).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(1.9, "basic").subscribers).toBe(1)
    expect(estimateMonthlyAffiliateEarnings(1.9, "basic").commissionCents).toBe(455)
    const capped = estimateMonthlyAffiliateEarnings(10000, "basic")
    expect(capped.subscribers).toBe(500)
    expect(capped.commissionCents).toBe(455 * 500)
    expect(estimateMonthlyAffiliateEarnings(0, "basic").priceCents).toBe(2200)
    expect(estimateMonthlyAffiliateEarnings(0, "basic").planName).toBe("Adventurer")
  })
})