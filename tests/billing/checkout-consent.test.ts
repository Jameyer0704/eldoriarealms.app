import { describe, expect, it, vi, afterEach } from "vitest"
import { readFileSync } from "node:fs"
import { countryFromRequest } from "@/lib/geo/vercel-country"
import {
  hashConsentIp,
  stripeCheckoutConsentExtras,
  validateCheckoutConsent,
} from "@/lib/billing/checkout-consent"
import { billingCountryFromCheckoutObject } from "@/lib/billing/checkout-billing-country"
import {
  isUsPurchaseGeoBlocked,
  US_PURCHASE_BLOCKED_MESSAGE,
  usPurchaseGeoBlocked,
} from "@/lib/billing/us-purchase"
import { CHECKOUT_TERMS_VERSION } from "@/lib/legal/checkout-terms"
import {
  CHECKOUT_US_RESIDENT_CHECKBOX_TEXT,
  checkoutTermsCheckboxText,
} from "@/lib/legal/checkout-consent-copy"

function validConsentInput(subscription: boolean) {
  return {
    consentTerms: true as const,
    consentUsResident: true as const,
    termsVersion: CHECKOUT_TERMS_VERSION,
    termsCheckboxText: checkoutTermsCheckboxText(subscription),
    usCheckboxText: CHECKOUT_US_RESIDENT_CHECKBOX_TEXT,
    pageUrl: "https://eldoria.test/pricing",
  }
}

describe("checkout consent validation", () => {
  it("rejects missing or false consent", () => {
    const req = new Request("https://eldoria.test/api/billing/pack", {
      headers: { "x-vercel-ip-country": "US" },
    })
    expect(validateCheckoutConsent({}, req, false).ok).toBe(false)
    expect(
      validateCheckoutConsent(
        { ...validConsentInput(false), consentTerms: false },
        req,
        false,
      ).ok,
    ).toBe(false)
    expect(
      validateCheckoutConsent(
        { ...validConsentInput(false), consentUsResident: false },
        req,
        false,
      ).ok,
    ).toBe(false)
  })

  it("rejects stale terms version", () => {
    const req = new Request("https://eldoria.test/api/billing/pack")
    const result = validateCheckoutConsent(
      { ...validConsentInput(false), termsVersion: "2020-01-01" },
      req,
      false,
    )
    expect(result.ok).toBe(false)
  })

  it("accepts valid dual consent and records geo country", () => {
    const req = new Request("https://eldoria.test/api/billing/pack", {
      headers: { "x-vercel-ip-country": "DE" },
    })
    const result = validateCheckoutConsent(validConsentInput(false), req, false)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.ctx.ipCountry).toBe("DE")
    }
  })

  it("requires subscription checkbox text when subscription is true", () => {
    const req = new Request("https://eldoria.test/api/billing/subscribe")
    const onceText = checkoutTermsCheckboxText(false)
    const result = validateCheckoutConsent(
      {
        ...validConsentInput(true),
        termsCheckboxText: onceText,
      },
      req,
      true,
    )
    expect(result.ok).toBe(false)
  })
})

describe("US-only purchase geo gate", () => {
  it("blocks when country header is non-US", () => {
    expect(isUsPurchaseGeoBlocked("DE")).toBe(true)
    expect(isUsPurchaseGeoBlocked("US")).toBe(false)
    expect(isUsPurchaseGeoBlocked(null)).toBe(false)
  })

  it("returns 403 message from paid checkout routes", () => {
    const req = new Request("https://eldoria.test/api/billing/pack", {
      headers: { "x-vercel-ip-country": "CA" },
    })
    expect(usPurchaseGeoBlocked(req)).toBe(true)
    expect(US_PURCHASE_BLOCKED_MESSAGE).toMatch(/US customers only/)
    const pack = readFileSync("app/api/billing/pack/route.ts", "utf8")
    expect(pack).toMatch(/usPurchaseGeoBlocked/)
    expect(pack).toMatch(/usPurchaseBlockedResponse/)
  })

  it("allows checkout when geo header is missing", () => {
    expect(usPurchaseGeoBlocked(new Request("https://eldoria.test/api/billing/pack"))).toBe(false)
  })
})

describe("billing country from Stripe checkout", () => {
  it("reads customer_details.address.country", () => {
    expect(
      billingCountryFromCheckoutObject({
        id: "cs_1",
        customer_details: { address: { country: "ca" } },
      }),
    ).toBe("CA")
    expect(billingCountryFromCheckoutObject({ id: "cs_1" })).toBeNull()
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
  it("includes published terms copy and requires billing address", () => {
    const extras = stripeCheckoutConsentExtras("https://play.eldoria.test", {
      subscription: true,
      submitMessage: "$22 every month. Renews until you cancel. Cancel any time in Account.",
    })
    expect(extras.billing_address_collection).toBe("required")
    const tos = extras.custom_text?.terms_of_service_acceptance
    const tosMsg = tos && typeof tos === "object" && "message" in tos ? tos.message : ""
    expect(tosMsg).toContain("Terms of Service")
    expect(tosMsg).toContain(CHECKOUT_TERMS_VERSION)
    const submit = extras.custom_text?.submit
    const submitMsg =
      submit && typeof submit === "object" && "message" in submit ? submit.message : ""
    expect(submitMsg).toMatch(/Renews until you cancel/)
  })
})

describe("vercel geo country", () => {
  it("reads x-vercel-ip-country", () => {
    const req = new Request("https://eldoria.test", {
      headers: { "x-vercel-ip-country": "US" },
    })
    expect(countryFromRequest(req)).toBe("US")
  })
})

describe("checkout routes enforce consent server-side", () => {
  const files = [
    "app/api/billing/checkout-session/route.ts",
    "app/api/billing/pack/route.ts",
    "app/api/billing/keepsake/route.ts",
    "app/api/billing/subscribe/route.ts",
  ]

  it("validates consent before creating sessions and attaches stripe session id after", () => {
    for (const file of files) {
      const src = readFileSync(file, "utf8")
      expect(src, file).toMatch(/validateCheckoutConsent/)
      expect(src, file).toMatch(/usPurchaseGeoBlocked/)
      expect(src, file).toMatch(/logCheckoutConsent/)
      expect(src, file).toMatch(/stripeSessionId:\s*null/)
      expect(src, file).toMatch(/attachCheckoutConsentStripeSession/)
    }
    const embedded = readFileSync("app/api/billing/checkout-session/route.ts", "utf8")
    expect(embedded).toMatch(
      /logCheckoutConsent[\s\S]*createStripeCheckoutSession/,
    )
  })
})

describe("checkout consent migration 023", () => {
  it("defines audit columns, nullable user, RLS, flagged_non_us", () => {
    const sql = readFileSync("scripts/023_checkout_consent_log.sql", "utf8")
    expect(sql).toMatch(/accepted_at/)
    expect(sql).toMatch(/terms_text_hash/)
    expect(sql).toMatch(/stripe_session_id/)
    expect(sql).toMatch(/ip_hash/)
    expect(sql).toMatch(/flagged_non_us/)
    expect(sql).toMatch(/terms_checkbox_text/)
    expect(sql).toMatch(/us_checkbox_text/)
    expect(sql).toMatch(/ON DELETE SET NULL/)
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/)
    expect(sql).not.toMatch(/withdrawal_waiver/)
  })
})

describe("processor flags non-US billing on checkout complete", () => {
  it("calls flagNonUsCheckoutBillingCountry in dispatch", () => {
    const src = readFileSync("lib/billing/processor.ts", "utf8")
    expect(src).toMatch(/flagNonUsCheckoutBillingCountry/)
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
    const { createStripeCheckoutSession, stripeSubmitMessage } = await import(
      "@/lib/billing/checkout-consent"
    )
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
      {
        subscription: false,
        submitMessage: stripeSubmitMessage({ amountLabel: "$6", interval: "once" }),
      },
    )
    expect(session.id).toBe("cs_ok")
    expect(create).toHaveBeenCalledTimes(2)
    expect(create.mock.calls[0][0]).toMatchObject({
      billing_address_collection: "required",
      consent_collection: { terms_of_service: "required" },
    })
    expect(create.mock.calls[1][0].consent_collection).toBeUndefined()
    expect(create.mock.calls[1][0].billing_address_collection).toBe("required")
  })
})