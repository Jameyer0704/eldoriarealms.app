import { describe, it, expect } from "vitest"
import { readFileSync } from "node:fs"
import { tierHasFeature, type TierFeature } from "@/lib/billing/plans"

describe("mature mode is not a paid tier feature", () => {
  it("tier feature union does not include mature", () => {
    const exercise = (feature: TierFeature) => tierHasFeature("max", feature)
    const features: TierFeature[] = [
      "images",
      "tts",
      "premium_narrator",
      "exclusive_archetypes",
      "priority_dm",
    ]
    for (const f of features) {
      expect(exercise(f)).toBe(true)
    }
    // @ts-expect-error mature must not be a billable TierFeature
    const _blocked: TierFeature = "mature"
    void _blocked
  })

  it("keeps billing and pricing copy free of mature-mode language", () => {
    const files = [
      "app/pricing/page.tsx",
      "app/pricing/pricing-client.tsx",
      "app/api/billing/checkout-session/route.ts",
      "app/api/billing/subscribe/route.ts",
      "app/api/billing/pack/route.ts",
      "app/api/billing/keepsake/route.ts",
      "components/billing/checkout-sales-consent.tsx",
      "components/billing/billing-interval-toggle.tsx",
      "components/marketing/pricing-compare.tsx",
      "components/marketing/pricing-faq.tsx",
      "lib/billing/catalog.json",
      "lib/billing/catalog-v2.json",
    ]
    const banned = /mature|nsfw|18\+|21\+|adult/i
    for (const file of files) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(banned)
    }
  })
})