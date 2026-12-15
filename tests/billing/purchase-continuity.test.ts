import { beforeEach, expect, it, vi } from "vitest"
import type { SQL } from "drizzle-orm"
import { PgDialect } from "drizzle-orm/pg-core"
import { handleBillingEvent } from "@/lib/billing/processor"
import { resolveTier } from "@/lib/billing/plans"

// Emulate both unique constraints independently. Only SQL parameters are
// evaluated, with no real database, account, mail, or provider involved.
const fixture = vi.hoisted(() => ({
  claimed: new Set<string>(),
  purchased: new Set<string>(),
  credits: vi.fn(),
  cosmetics: vi.fn(),
  mail: vi.fn(),
  ledger: vi.fn(),
}))

function insertOnce(rows: Set<string>, key: string) {
  return {
    onConflictDoNothing: () => ({
      returning: () => {
        if (rows.has(key)) return []
        rows.add(key)
        return [{ id: key }]
      },
    }),
  }
}

vi.mock("@/lib/db/index", () => ({
  db: {
    insert: () => ({ values: ({ id }: { id: string }) => insertOnce(fixture.claimed, id) }),
    delete: () => ({
      where: (filter: SQL) => {
        const [id] = new PgDialect().sqlToQuery(filter).params
        if (typeof id !== "string") throw new Error("Missing fixture claim ID")
        return fixture.claimed.delete(id)
      },
    }),
    transaction: (run: (tx: unknown) => Promise<unknown>) =>
      run({
        insert: () => ({
          values: (row: { stripeCheckoutSessionId: string }) =>
            insertOnce(fixture.purchased, row.stripeCheckoutSessionId),
        }),
        update: () => ({
          set: ({ turnCredits }: { turnCredits: SQL }) => ({
            where: (filter: SQL) => {
              const dialect = new PgDialect()
              fixture.credits(
                dialect.sqlToQuery(filter).params,
                dialect.sqlToQuery(turnCredits).params,
              )
            },
          }),
        }),
      }),
  },
}))
vi.mock("@/lib/email", () => ({ sendLifecycleEmail: fixture.mail, sendEmail: vi.fn() }))
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/billing/apply-cosmetics-grant", () => ({
  applyCosmeticsGrantToUser: fixture.cosmetics,
}))
vi.mock("@/lib/billing/revenue-ledger", () => ({ recordRevenueLedgerEntries: fixture.ledger }))
vi.mock("@/lib/billing/checkout-billing-country", () => ({
  flagNonUsCheckoutBillingCountry: vi.fn(),
}))

beforeEach(() => {
  fixture.claimed.clear()
  fixture.purchased.clear()
  vi.clearAllMocks()
})

const pack = {
  id: "synthetic-checkout",
  mode: "payment",
  payment_status: "paid",
  client_reference_id: "hero",
  customer_email: "hero@example.test",
  payment_intent: "synthetic-intent",
  metadata: { kind: "turn_pack", userId: "hero", turns: "40" },
}
const keepsake = {
  ...pack,
  metadata: {
    kind: "keepsake_pack",
    userId: "hero",
    product: "journal_themes",
    markerTurns: "910002",
  },
}

function deliver(id: string, type: string, object: Record<string, unknown>) {
  return handleBillingEvent(
    { id, type: "checkout.session." + type, processor: "stripe" },
    { object },
  )
}

it("never grants a canceled, failed or pending purchase", async () => {
  for (const type of ["expired", "async_payment_failed", "completed"]) {
    await deliver(type, type, { ...pack, payment_status: "unpaid" })
  }
  expect(fixture.purchased.size).toBe(0)
  expect(fixture.credits).not.toHaveBeenCalled()
  expect(fixture.mail).not.toHaveBeenCalled()
})

it("grants a delayed paid pack once to its owner and sends just one receipt on replay", async () => {
  await deliver("pending", "completed", { ...pack, payment_status: "unpaid" })
  await deliver("paid", "async_payment_succeeded", pack)
  await deliver("paid", "async_payment_succeeded", pack)
  await deliver("repeated", "async_payment_succeeded", pack)
  expect(fixture.credits).toHaveBeenCalledExactlyOnceWith(["hero"], [40])
  expect(fixture.mail).toHaveBeenCalledExactlyOnceWith("receipt", pack.customer_email)
})

it("retries a failed ledger write without repeating the completed grant or receipt", async () => {
  fixture.ledger.mockRejectedValueOnce(new Error("ledger unavailable"))
  await expect(deliver("retry", "completed", pack)).rejects.toThrow("ledger unavailable")
  expect(fixture.claimed.has("retry")).toBe(false)
  await deliver("retry", "completed", pack)
  expect(fixture.ledger).toHaveBeenCalledTimes(2)
  expect(fixture.credits).toHaveBeenCalledExactlyOnceWith(["hero"], [40])
  expect(fixture.mail).toHaveBeenCalledTimes(1)
})

it("honors a legacy checkout with just the account reference", async () => {
  await deliver("legacy", "completed", {
    ...pack,
    metadata: { kind: "turn_pack", turns: "40" },
  })
  expect(fixture.credits).toHaveBeenCalledExactlyOnceWith(["hero"], [40])
})

it("unlocks only the buyer's journal theme once and never turns the marker into credits", async () => {
  await deliver("pending", "completed", { ...keepsake, payment_status: "unpaid" })
  expect(fixture.cosmetics).not.toHaveBeenCalled()
  await deliver("success", "async_payment_succeeded", keepsake)
  await deliver("repeated", "completed", keepsake)
  expect(fixture.cosmetics).toHaveBeenCalledExactlyOnceWith(
    "hero",
    ["journal_themes"],
    expect.anything(),
  )
  expect(fixture.credits).not.toHaveBeenCalled()
})

it.each([pack, keepsake])(
  "leaves conflicting $metadata.kind ownership unclaimed for review",
  async (purchase) => {
    await expect(
      deliver("conflict", "completed", {
        ...purchase,
        client_reference_id: "other-hero",
      }),
    ).rejects.toThrow(/ownership/)
    expect(fixture.claimed.size).toBe(0)
    expect(fixture.purchased.size).toBe(0)
    expect(fixture.credits).not.toHaveBeenCalled()
    expect(fixture.cosmetics).not.toHaveBeenCalled()
    expect(fixture.mail).not.toHaveBeenCalled()
  },
)

it("does not confirm a pending subscription before the delayed payment succeeds", async () => {
  const subscription = { ...pack, mode: "subscription", metadata: { checkoutPlan: "basic_annual" } }
  await deliver("pending", "completed", { ...subscription, payment_status: "unpaid" })
  expect(fixture.mail).not.toHaveBeenCalled()
  await deliver("confirmed", "async_payment_succeeded", subscription)
  expect(fixture.mail).toHaveBeenCalledExactlyOnceWith("subscription_purchase", pack.customer_email, {
    subscriptionPurchase: expect.objectContaining({ interval: "year", priceLabel: expect.any(String) }),
  })
  expect(fixture.credits).not.toHaveBeenCalled()
})

it("preserves confirmation when the subscription requires no initial payment", async () => {
  await deliver("trial", "completed", {
    ...pack,
    mode: "subscription",
    metadata: {},
    payment_status: "no_payment_required",
  })
  expect(fixture.mail).toHaveBeenCalledExactlyOnceWith("subscription_purchase", pack.customer_email, {
    subscriptionPurchase: undefined,
  })
  expect(fixture.credits).not.toHaveBeenCalled()
})

it("keeps scheduled cancellation active until the synced status ends it, preserving banked turns", async () => {
  const current = { plan: "medium_annual", status: "active", cancel_at_period_end: true }
  const ended = { ...current, status: "canceled" }
  expect(resolveTier([current])).toBe("medium")
  await handleBillingEvent(
    { id: "ending", type: "customer.subscription.deleted", processor: "stripe" },
    { object: ended },
  )
  expect(resolveTier([ended])).toBe("free")
  expect(fixture.credits).not.toHaveBeenCalled()
})
