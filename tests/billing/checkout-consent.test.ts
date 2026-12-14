import { describe, expect, it, vi, afterEach } from "vitest"
import { readFileSync } from "node:fs"
import { countryFromRequest, requiresWithdrawalWaiver } from "@/lib/geo/vercel-country"
import {
  hashConsentIp,
  stripeCheckoutConsentExtras,
  validateCheckoutConsent,
} from "@/lib/billing/checkout-consent"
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

describe("consent IP hash", () => {
  const saved = process.env.BETTER_AUTH_SECRET
  afterEach(() => {
    if (saved === undefined) delete process.env.BETTER_AUTH_SECRET
    else process.env.BETTER_AUTH_SECRET = saved
  })

  it("SHA-256 hashes IP with server salt, never storing raw IP", () => {
    process.env.BETTER_AUTH_SECRET = "test-consent-pepper"
    const req = new Request("https://eldoria.test", {
      headers: { "x-forwarded-for": "203.0.113.5" },
    })
    const hash = hashConsentIp(req)
    expect(hash).toMatch(/^[a-f0-9]{64}$/)
    expect(hash).not.toContain("203.0.113.5")
  })
})

describe("stripe checkout custom terms text", () => {
  it("links Eldoria /terms from the app base URL", () => {
    const extras = stripeCheckoutConsentExtras("https://play.eldoria.test")
    const tos = extras.custom_text?.terms_of_service_acceptance
    expect(tos && typeof tos === "object" && "message" in tos ? tos.message : "").toContain(
      "https://play.eldoria.test/terms",
    )
    expect(tos && typeof tos === "object" && "message" in tos ? tos.message : "").toMatch(
      /All sales are final/,
    )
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

  it("validates consent before creating sessions and logs stripe session id after", () => {
    for (const file of files) {
      const src = readFileSync(file, "utf8")
      expect(src, file).toMatch(/validateCheckoutConsent/)
    }
    const embedded = readFileSync("app/api/billing/checkout-session/route.ts", "utf8")
    expect(embedded).toMatch(
      /const consent = validateCheckoutConsent[\s\S]*createStripeCheckoutSession/,
    )
    expect(embedded).toMatch(/stripeSessionId:\s*checkout\.id/)
    const subscribe = readFileSync("app/api/billing/subscribe/route.ts", "utf8")
    expect(subscribe).toMatch(/const consent = validateCheckoutConsent[\s\S]*upgradeSubscription/)
  })
})

describe("checkout consent migration 023", () => {
  it("defines audit columns, nullable user, RLS, and accepted_at", () => {
    const sql = readFileSync("scripts/023_checkout_consent_log.sql", "utf8")
    expect(sql).toMatch(/accepted_at/)
    expect(sql).toMatch(/stripe_session_id/)
    expect(sql).toMatch(/ip_hash/)
    expect(sql).toMatch(/ON DELETE SET NULL/)
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/)
    expect(sql).not.toMatch(/consented_at/)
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
    process.env.BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET ?? "test-pepper"
    const { createStripeCheckoutSession } = await import("@/lib/billing/checkout-consent")
    const create = vi
      .fn()
      .mockRejectedValueOnce(new Error("You must provide a Terms of Service URL in business settings"))
      .mockResolvedValueOnce({ id: "cs_ok", url: "https://checkout.stripe.test" })
    const stripe = { checkout: { sessions: { create } } } as unknown as import("stripe").default
    const req = new Request("https://eldoria.test/api/billing/pack")
    const session = await createStripeCheckoutSession(
      stripe,
      {
        mode: "payment",
        line_items: [{ price: "price_x", quantity: 1 }],
      },
      req,
    )
    expect(session.id).toBe("cs_ok")
    expect(create).toHaveBeenCalledTimes(2)
    expect(create.mock.calls[0][0]).toMatchObject({
      consent_collection: { terms_of_service: "required" },
      custom_text: {
        terms_of_service_acceptance: {
          message: expect.stringContaining("/terms"),
        },
      },
    })
    expect(create.mock.calls[1][0].consent_collection).toBeUndefined()
  })
})