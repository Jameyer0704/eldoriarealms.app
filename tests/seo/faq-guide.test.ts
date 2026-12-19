import { describe, expect, it } from "vitest"
import { FREE_DAILY_AI_TURNS, PLANS, TURN_PACK } from "@/lib/billing/plans"
import { PARTY_HOST_OUT_OF_TURNS } from "@/lib/game/party-gate"
import {
  PLAYER_REFERRAL_BONUS_TURNS,
  PLAYER_REFERRAL_MONTHLY_CAP,
} from "@/lib/growth/player-referral-math"
import { faqGuide } from "@/lib/seo/faq-data"
import { breadcrumbListJsonLd, faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"

const banned = /mature|adult|nsfw|18\+|21\+|erotica|spicy/i

describe("faq guide", () => {
  it("has four categories and sixteen live answers", () => {
    const categories = faqGuide()
    expect(categories.map((c) => c.title)).toEqual([
      "Getting Started",
      "Playing on iPhone and Mobile",
      "Co-op and Sharing Stories",
      "Plans and Free Turns",
    ])
    const entries = categories.flatMap((c) => c.entries)
    expect(entries).toHaveLength(16)
    const questions = entries.map((e) => e.question)
    expect(new Set(questions).size).toBe(16)
    for (const entry of entries) {
      expect(entry.question.length).toBeGreaterThan(0)
      expect(entry.question.length).toBeLessThan(600)
      expect(entry.answer.length).toBeGreaterThan(0)
      expect(entry.answer.length).toBeLessThan(600)
    }
    const joined = entries.map((e) => e.answer).join("\n")
    expect(joined).toContain("4 turns")
    for (const plan of PLANS) {
      expect(joined).toContain(`${plan.annualPriceUsd.toFixed(2)}/year`)
    }
    expect(joined).not.toMatch(/\$\d+\.\d\/year/)
    expect(joined).toContain(String(FREE_DAILY_AI_TURNS))
    expect(joined).toContain(TURN_PACK.name)
    expect(joined).toContain(String(TURN_PACK.turns))
    for (const plan of PLANS) {
      expect(joined).toContain(plan.name)
      expect(joined).toContain(String(plan.priceUsd))
      expect(joined).toContain(plan.aiTurnsPerMonth.toLocaleString())
    }
    expect(joined).toContain(String(PLAYER_REFERRAL_BONUS_TURNS))
    expect(joined).toContain(String(PLAYER_REFERRAL_MONTHLY_CAP))
    expect(joined).toContain(PARTY_HOST_OUT_OF_TURNS)
    expect(joined).toContain("Continue with Google")
    expect(joined).toContain("Download story book")
    expect(joined).toContain("Download HTML Book")
    expect(joined).toContain("/join/")
    expect(joined).toContain("Custom world")
    expect(joined).toContain("Cancel Subscription")
    expect(joined).not.toMatch(banned)

    const json = faqPageJsonLd(entries)
    expect(json["@type"]).toBe("FAQPage")
    expect(json.mainEntity).toHaveLength(16)
    expect(serializeJsonLd(json)).not.toContain("</")

    const crumbs = breadcrumbListJsonLd({
      origin: "https://eldoria.app",
      crumbs: [
        { name: "Eldoria", path: "/" },
        { name: "FAQ", path: "/faq" },
      ],
    })
    expect(crumbs["@type"]).toBe("BreadcrumbList")
    expect(crumbs.itemListElement[0]?.item).toBe("https://eldoria.app")
    expect(crumbs.itemListElement[1]?.item).toBe("https://eldoria.app/faq")
    expect(JSON.stringify(crumbs)).not.toContain("World")
  })
})