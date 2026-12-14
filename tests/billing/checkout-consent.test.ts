import { describe, expect, it, vi } from "vitest"
import { readFileSync } from "node:fs"
import { countryFromRequest, requiresWithdrawalWaiver } from "@/lib/geo/vercel-country"
import { validateCheckoutConsent } from "@/lib/billing/checkout-consent"
import { CHECKOUT_TERMS_VERSION } from "@/lib/legal/checkout-terms"

describe("checkout consent validation", () => {
  it("rejects missing or false consent", () => {
    const req = new Request("https://eldoria.test/api/billing/pack", {
      headers: { "x-vercel-ip-country": "US" },
    })
    expect(validateCheckoutConsent({}, req).ok).toBe(false)
    expect(validateCheckoutConsent({ consent: false, termsVersion: CHECKOUT_TERMS_VERSION }, req).ok).toBe(
      false,
    )
  })

  it("rejects stale terms version", () => {
    const req = new Request("https://eldoria.test/api/billing/pack")
    const result = validateCheckoutConsent({ consent: true, termsVersion: "2020-01-01" }, req)
    expect(result.ok).toBe(false)
  })

  it("accepts valid consent and flags EU waiver", () => {
    const req = new Request("https://eldoria.test/api/billing/pack", {
      headers: { "x-vercel-ip-country": "DE" },
    })
    const result = validateCheckoutConsent(
      { consent: true, termsVersion: CHECKOUT_TERMS_VERSION },
      req,
    )
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.ctx.country).toBe("DE")
      expect(result.ctx.withdrawalWaiver).toBe(true)
    }
  })

  it("flags withdrawal waiver when country is unknown", () => {
    const req = new Request("https://eldoria.test/api/billing/pack")
    const result = validateCheckoutConsent(
      { consent: true, termsVersion: CHECKOUT_TERMS_VERSION },
      req,
    )
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.ctx.country).toBeNull()
      expect(result.ctx.withdrawalWaiver).toBe(true)
    }
  })
})

describe("vercel geo country", () => {
  it("reads x-vercel-ip-country", () => {
    const req = new Request("https://eldoria.test", {
      headers: { "x-vercel-ip-country": "gb" },
    })
    expect(countryFromRequest(req)).toBe("GB")
    expect(requiresWithdrawalWaiver("GB")).toBe(true)
    expect(requiresWithdrawalWaiver("US")).toBe(false)
  })
})

describe("checkout routes enforce consent server-side", () => {
  const files = [
    "app/api/billing/checkout-session/route.ts",
    "app/api/billing/pack/route.ts",
    "app/api/billing/keepsake/route.ts",
    "app/api/billing/subscribe/route.ts",
  ]

  it("calls validateCheckoutConsent before creating sessions", () => {
    for (const file of files) {
      const src = readFileSync(file, "utf8")
      expect(src, file).toMatch(/validateCheckoutConsent/)
      expect(src, file).toMatch(/CHECKOUT_TERMS_VERSION|termsVersion/)
    }
  })
})

describe("STRIPE_PRICE_*_V2 env names", () => {
  it("matches the canonical catalog on main", () => {
    const src = readFileSync("lib/billing/stripe-price-catalog.ts", "utf8")
    const expected = [
      "STRIPE_PRICE_ADVENTURER_MONTHLY_V2",
      "STRIPE_PRICE_ADVENTURER_ANNUAL_V2",
      "STRIPE_PRICE_HERO_MONTHLY_V2",
      "STRIPE_PRICE_HERO_ANNUAL_V2",
      "STRIPE_PRICE_LEGEND_MONTHLY_V2",
      "STRIPE_PRICE_LEGEND_ANNUAL_V2",
      "STRIPE_PRICE_SOVEREIGN_MONTHLY_V2",
      "STRIPE_PRICE_SOVEREIGN_ANNUAL_V2",
      "STRIPE_PRICE_TORCHLIGHT_V2",
      "STRIPE_PRICE_KEEPSAKE_PORTRAIT_STYLES_V2",
      "STRIPE_PRICE_KEEPSAKE_JOURNAL_THEMES_V2",
      "STRIPE_PRICE_KEEPSAKE_HERO_OUTFITS_V2",
      "STRIPE_PRICE_KEEPSAKE_BUNDLE_V2",
    ]
    for (const name of expected) {
      expect(src).toContain(name)
    }
  })
})

describe("createStripeCheckoutSession graceful terms URL", () => {
  it("retries without consent_collection when Stripe rejects missing business terms URL", async () => {
    const { createStripeCheckoutSession } = await import("@/lib/billing/checkout-consent")
    const create = vi
      .fn()
      .mockRejectedValueOnce(new Error("You must provide a Terms of Service URL in business settings"))
      .mockResolvedValueOnce({ id: "cs_ok", url: "https://checkout.stripe.test" })
    const stripe = { checkout: { sessions: { create } } } as unknown as import("stripe").default
    const session = await createStripeCheckoutSession(stripe, {
      mode: "payment",
      line_items: [{ price: "price_x", quantity: 1 }],
    })
    expect(session.id).toBe("cs_ok")
    expect(create).toHaveBeenCalledTimes(2)
    expect(create.mock.calls[0][0]).toMatchObject({
      consent_collection: { terms_of_service: "required" },
    })
    expect(create.mock.calls[1][0].consent_collection).toBeUndefined()
  })
})