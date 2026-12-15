import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { POST } from "@/app/api/billing/checkout-session/route"
import { checkoutConsentPayload } from "@/lib/billing/checkout-consent-payload"

// Invoke the route in memory. The session, catalog, payment adapter and every
// database side effect are disposable doubles. Keep actual consent validation.
const fixture = vi.hoisted(() => ({
  session: vi.fn(),
  create: vi.fn(),
  consent: vi.fn(),
  attach: vi.fn(),
  select: vi.fn(),
  write: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({ getAuthSession: fixture.session }))
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn() } }))
vi.mock("@/lib/security/rate-limit", () => ({ clientIp: () => "127.0.0.1" }))
vi.mock("@/lib/db/index", () => ({
  db: {
    select: fixture.select,
    update: fixture.write,
    insert: fixture.write,
    delete: fixture.write,
  },
}))
vi.mock("@/lib/billing/plans", () => ({
  TURN_PACK: { priceUsd: 3, turns: 30 },
  getPlan: () => ({ priceUsd: 7, annualPriceUsd: 70 }),
}))
vi.mock("@/lib/billing/stripe-prices", () => ({
  turnPackPriceId: () => "fixture-pack",
  stripePriceId: (plan: string, interval: string) => `fixture-${plan}-${interval}`,
}))
vi.mock("stripe", () => ({
  default: class {
    checkout = { sessions: { create: fixture.create } }
  },
}))
vi.mock("@/lib/billing/checkout-consent", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/billing/checkout-consent")>()),
  logCheckoutConsent: fixture.consent,
  attachCheckoutConsentStripeSession: fixture.attach,
}))

const origin = "http://127.0.0.1:3196"
const returnUrl = origin + "/game/11111111-1111-4111-8111-111111111111"
const hero = { id: "hero", email: "hero@example.test" }
const pack = { kind: "pack" }
const plan = { kind: "plan", tierId: "basic", interval: "year" }

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "in-memory-fixture")
  vi.stubEnv("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "fixture-public")
  vi.stubEnv("BETTER_AUTH_URL", origin)
  fixture.session.mockResolvedValue({ user: hero })
  fixture.consent.mockResolvedValue("fixture-consent")
  fixture.select.mockReturnValue({
    from: () => ({ where: async () => [{ stripeCustomerId: "fixture-customer" }] }),
  })
  fixture.create.mockResolvedValue({ id: "fixture-session", client_secret: "fixture-display" })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

function start(offer: typeof pack | typeof plan, edits = {}, country = "US") {
  const body = {
    ...offer,
    returnUrl,
    ...checkoutConsentPayload(offer.kind === "plan", true, true, returnUrl),
    ...edits,
  }
  return POST(
    new Request(origin + "/api/billing/checkout-session", {
      method: "POST",
      headers: { origin, host: new URL(origin).host, "x-vercel-ip-country": country },
      body: JSON.stringify(body),
    }),
  )
}

describe.each([
  { offer: pack, mode: "payment", key: "turn_pack", price: "fixture-pack" },
  { offer: plan, mode: "subscription", key: "basic_annual", price: "fixture-basic-year" },
])("adventure checkout for $mode", ({ offer, mode, key, price }) => {
  it.each([
    { reason: "unsigned player", status: 401, edits: {} },
    { reason: "non-US location", status: 403, edits: {}, country: "CA" },
    { reason: "missing agreement", status: 400, edits: { consentTerms: false } },
    { reason: "missing residency", status: 400, edits: { consentUsResident: false } },
    { reason: "outdated terms", status: 400, edits: { termsVersion: "previous" } },
  ])("stops before checkout for $reason", async ({ status, edits, country }) => {
    if (status === 401) fixture.session.mockResolvedValueOnce(null)
    expect((await start(offer, edits, country)).status).toBe(status)
    expect(fixture.select).not.toHaveBeenCalled()
    expect(fixture.create).not.toHaveBeenCalled()
    expect(fixture.consent).not.toHaveBeenCalled()
  })

  it("preserves the adventure return and records consent without granting access", async () => {
    const response = await start(offer)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      clientSecret: "fixture-display",
      publishableKey: "fixture-public",
      sessionId: "fixture-session",
    })
    expect(fixture.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        mode,
        client_reference_id: hero.id,
        customer: "fixture-customer",
        ui_mode: "embedded",
        return_url: returnUrl,
        line_items: [{ price, quantity: 1 }],
        consent_collection: { terms_of_service: "required" },
        billing_address_collection: "required",
      }),
    )
    expect(fixture.consent).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        userId: hero.id,
        offerKey: key,
        stripeSessionId: null,
        ctx: expect.objectContaining({ ipCountry: "US", pageUrl: returnUrl }),
      }),
    )
    expect(fixture.consent).toHaveBeenCalledBefore(fixture.create)
    expect(fixture.create).toHaveBeenCalledBefore(fixture.attach)
    expect(fixture.attach).toHaveBeenCalledExactlyOnceWith("fixture-consent", "fixture-session")
    expect(fixture.write).not.toHaveBeenCalled()
  })

  it("requires a saved agreement before issuing a checkout", async () => {
    fixture.consent.mockRejectedValueOnce(new Error("Fixture unavailable"))
    const response = await start(offer)
    expect(response.status).toBe(502)
    expect(fixture.create).not.toHaveBeenCalled()
    expect(fixture.attach).not.toHaveBeenCalled()
    expect(await response.json()).not.toHaveProperty("clientSecret")
  })

  it("withholds checkout when the agreement cannot be linked", async () => {
    fixture.attach.mockRejectedValueOnce(new Error("Fixture unavailable"))
    const response = await start(offer)
    expect(response.status).toBe(502)
    expect(fixture.create).toHaveBeenCalledOnce()
    expect(fixture.attach).toHaveBeenCalledOnce()
    expect(await response.json()).toEqual({ error: "Could not record checkout consent" })
    expect(fixture.write).not.toHaveBeenCalled()
  })

  it("offers no purchase or grant when session creation fails", async () => {
    fixture.create.mockRejectedValueOnce(new Error("Fixture offline"))
    const response = await start(offer)
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ error: "Could not start checkout" })
    expect(fixture.consent).toHaveBeenCalledOnce()
    expect(fixture.attach).not.toHaveBeenCalled()
    expect(fixture.write).not.toHaveBeenCalled()
  })
})

it("requires the recurring agreement before starting a subscription", async () => {
  const response = await start(plan, checkoutConsentPayload(false, true, true, returnUrl))
  expect(response.status).toBe(400)
  expect(fixture.create).not.toHaveBeenCalled()
})
