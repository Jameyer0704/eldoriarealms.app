import { describe, expect, it } from "vitest"
import catalog from "@/lib/billing/catalog.json"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { FREE_DAILY_AI_TURNS, PLANS, TURN_PACK } from "@/lib/billing/plans"
import { tierLimits } from "@/lib/billing/tier-limits"
import { PLAYER_REFERRAL_BONUS_TURNS, PLAYER_REFERRAL_MONTHLY_CAP } from "@/lib/growth/player-referral-math"
import { PARTY_HOST_OUT_OF_TURNS } from "@/lib/game/party-gate"
import { pricingComparison, pricingFaqs } from "@/lib/pricing/faq"

const BANNED = /mature|adult|nsfw|18\+|21\+/i

describe("pricing faq", () => {
  it("uses the live catalog for names, prices, and allowances", () => {
    const faqs = pricingFaqs()
    const blob = faqs.map((item) => `${item.question}\n${item.answer}`).join("\n")
    expect(faqs.map((item) => item.id)).toEqual(["turns", "free", "devices", "cancel", "coop"])
    expect(blob).toContain(`Guests get ${GUEST_TURN_CAP} turns in total`)
    expect(blob).toContain(`${FREE_DAILY_AI_TURNS} turns`)
    expect(blob).toContain(`${PLANS[1].annualPriceUsd.toFixed(2)}`)
    expect(blob).toContain(`${PLAYER_REFERRAL_BONUS_TURNS} bonus turns`)
    expect(blob).toContain(`${PLAYER_REFERRAL_MONTHLY_CAP} friends`)
    expect(blob).toContain(TURN_PACK.name)
    expect(blob).toContain(String(TURN_PACK.turns))
    expect(blob).toContain(String(TURN_PACK.priceUsd))
    expect(blob).toContain(PARTY_HOST_OUT_OF_TURNS)
    expect(blob).toContain("Cancel Subscription")
    expect(blob).toContain("Stripe")
    expect(blob).not.toMatch(BANNED)
    expect(blob).not.toMatch(/\b1,500\b|\b4,000 turns\b|unlimited turns/i)
    for (const plan of catalog.plans) {
      expect(blob).toContain(plan.name)
      expect(blob).toContain(String(plan.priceUsd))
      expect(blob).toContain(plan.aiTurnsPerMonth.toLocaleString())
    }
    expect(FREE_DAILY_AI_TURNS).toBe(catalog.freeDailyTurns)
  })

  it("builds comparison cells from PLANS and the free tier limits", () => {
    const model = pricingComparison()
    expect(model.columns.map((column) => column.id)).toEqual(["free", ...PLANS.map((plan) => plan.id)])
    const free = model.columns[0]
    expect(free?.monthlyPriceLabel).toBe("Free")
    expect(free?.cells.turns).toBe(`${FREE_DAILY_AI_TURNS}/day`)
    expect(free?.cells.savedAdventures).toBe(String(tierLimits("free").savedAdventures))
    for (const plan of PLANS) {
      const column = model.columns.find((item) => item.id === plan.id)
      expect(column?.name).toBe(plan.name)
      expect(column?.monthlyPriceLabel).toBe(`$${plan.priceUsd}/mo`)
      expect(column?.annualPriceLabel).toMatch(/^\$\d+\.\d{2}\/yr$/)
      expect(column?.cells.turns).toBe(`${plan.aiTurnsPerMonth.toLocaleString()}/mo`)
      expect(column?.cells.savedAdventures).toBe(String(plan.limits.savedAdventures))
    }
    const hero = model.columns.find((column) => column.id === "medium")
    expect(hero?.cells.priorityDm).toBe("—")
    const sovereign = model.columns.find((column) => column.id === "max")
    expect(sovereign?.cells.priorityDm).toBe("Yes")
    expect(sovereign?.cells.turnRolloverPercent).toBe(`${PLANS.find((plan) => plan.id === "max")!.limits.turnRolloverPercent}%`)
    expect(JSON.stringify(model)).not.toMatch(BANNED)
  })
})