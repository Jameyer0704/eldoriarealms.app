import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { eq } from "drizzle-orm"
import { db, engine } from "@/lib/db/index"
import {
  billingEvents,
  gameEvents,
  gameSessions,
  packPurchases,
  players,
  subscription,
  user,
} from "@/lib/db/schema"
import { handleBillingEvent } from "@/lib/billing/processor"
import { getUserTier } from "@/lib/billing/quota"
import { createTables } from "./table-definitions.mjs"

// This suite always uses its own in-memory PostgreSQL engine, even when
// the campaign suite uses native connections. No URL or disk path accepted.
vi.mock("@/lib/db/index", async () => {
  const { PGlite } = await import("@electric-sql/pglite")
  const { drizzle } = await import("drizzle-orm/pglite")
  const engine = new PGlite()
  return { db: drizzle(engine), engine }
})
const effects = vi.hoisted(() => ({ mail: vi.fn(), ledger: vi.fn() }))
vi.mock("@/lib/email", () => ({ sendLifecycleEmail: effects.mail, sendEmail: vi.fn() }))
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/billing/revenue-ledger", () => ({ recordRevenueLedgerEntries: effects.ledger }))
vi.mock("@/lib/billing/checkout-billing-country", () => ({
  flagNonUsCheckoutBillingCountry: vi.fn(),
}))
vi.mock("@/lib/billing/stripe-price-catalog", () => ({
  tierIdFromStripePriceId: vi.fn(),
  isCatalogV2ForTier: () => false,
  readEnvPriceId: () => "",
}))
vi.mock("stripe", () => ({ default: vi.fn() }))

const pack = {
  id: "fixture-checkout",
  mode: "payment",
  payment_status: "paid",
  customer_email: "mira@example.test",
  payment_intent: "fixture-payment",
  client_reference_id: "mira",
  metadata: { kind: "turn_pack", userId: "mira", turns: "40" },
}
const deliver = (id, type = "completed", object = pack) =>
  handleBillingEvent({ id, type: "checkout.session." + type, processor: "stripe" }, { object })

async function balances() {
  return db.select({ id: user.id, credits: user.turnCredits }).from(user).orderBy(user.id)
}

async function adventures() {
  return {
    sessions: await db.select().from(gameSessions).orderBy(gameSessions.id),
    heroes: await db.select().from(players).orderBy(players.id),
    log: await db.select().from(gameEvents).orderBy(gameEvents.id),
  }
}

const prior = [
  { id: "mira", credits: 5 },
  { id: "orin", credits: 8 },
]
const paid = [
  { id: "mira", credits: 45 },
  { id: "orin", credits: 8 },
]
let saved

beforeAll(async () => {
  await createTables(engine, [
    user,
    gameSessions,
    players,
    gameEvents,
    billingEvents,
    packPurchases,
    subscription,
  ])
})
afterAll(() => engine.close())
beforeEach(async () => {
  vi.clearAllMocks()
  await engine.exec(
    'TRUNCATE "user", game_sessions, players, game_events, billing_events, pack_purchases, subscription',
  )
  for (const { id, credits } of prior) {
    await db
      .insert(user)
      .values({ id, name: id, email: id + "@example.test", turnCredits: credits })
    await db.insert(gameSessions).values({
      id,
      owner_user_id: id,
      name: id + " voyage",
      status: id === "mira" ? "paused" : "playing",
      story_memory: { tideglass: { version: 1, moves: [id === "mira" ? "ferry" : "writ"] } },
    })
    await db
      .insert(players)
      .values({ id, session_id: id, user_id: id, character_name: id, conditions: ["inspired"] })
    await db.insert(gameEvents).values({
      id,
      session_id: id,
      player_id: id,
      event_type: "narration",
      message: id + " reached the quay.",
    })
  }
  saved = await adventures()
})

describe("synthetic purchase continuity in embedded PostgreSQL", () => {
  it("credits only the buyer once after delayed confirmation and preserves both saves", async () => {
    await deliver("pending", "completed", { ...pack, payment_status: "unpaid" })
    expect(await balances()).toEqual(prior)
    await deliver("paid", "async_payment_succeeded")
    await deliver("paid", "async_payment_succeeded")
    await deliver("same-checkout", "async_payment_succeeded")
    expect(await balances()).toEqual(paid)
    expect(await db.select().from(packPurchases)).toMatchObject([
      { userId: "mira", turns: 40, stripeCheckoutSessionId: pack.id },
    ])
    expect(await db.select().from(billingEvents)).toHaveLength(3)
    expect(effects.mail).toHaveBeenCalledTimes(1)
    expect(await adventures()).toEqual(saved)
  })

  it("leaves expired and failed checkouts without an entitlement", async () => {
    for (const type of ["expired", "async_payment_failed"]) {
      await deliver(type, type, { ...pack, payment_status: "unpaid" })
    }
    expect(await db.select().from(packPurchases)).toHaveLength(0)
    expect(await balances()).toEqual(prior)
    expect(effects.mail).not.toHaveBeenCalled()
    expect(await adventures()).toEqual(saved)
  })

  it("releases the event claim on conflicting ownership without paying either account", async () => {
    await expect(
      deliver("conflict", "completed", { ...pack, client_reference_id: "orin" }),
    ).rejects.toThrow(/ownership/)
    expect(await db.select().from(billingEvents)).toHaveLength(0)
    expect(await db.select().from(packPurchases)).toHaveLength(0)
    expect(await balances()).toEqual(prior)
    expect(await adventures()).toEqual(saved)
  })

  it("resumes after a downstream failure without repeating a committed credit", async () => {
    effects.ledger.mockRejectedValueOnce(new Error("fixture ledger offline"))
    await expect(deliver("retry")).rejects.toThrow("fixture ledger offline")
    expect(await db.select().from(billingEvents)).toHaveLength(0)
    expect(await balances()).toEqual(paid)
    await deliver("retry")
    expect(await db.select().from(billingEvents)).toHaveLength(1)
    expect(await db.select().from(packPurchases)).toHaveLength(1)
    expect(await balances()).toEqual(paid)
    expect(effects.mail).toHaveBeenCalledTimes(1)
    expect(await adventures()).toEqual(saved)
  })

  it("rolls the purchase back when PostgreSQL rejects the credit update, then permits retry", async () => {
    // Force a real integer overflow after the purchase insert, inside the grant transaction.
    await db.update(user).set({ turnCredits: 2_147_483_647 }).where(eq(user.id, "mira"))
    await expect(deliver("write-retry")).rejects.toThrow()
    expect(await db.select().from(billingEvents)).toHaveLength(0)
    expect(await db.select().from(packPurchases)).toHaveLength(0)
    expect(effects.mail).not.toHaveBeenCalled()
    await db.update(user).set({ turnCredits: 5 }).where(eq(user.id, "mira"))
    await deliver("write-retry")
    expect(await db.select().from(packPurchases)).toHaveLength(1)
    expect(await balances()).toEqual(paid)
    expect(effects.mail).toHaveBeenCalledTimes(1)
    expect(await adventures()).toEqual(saved)
  })

  it("applies a repeated full refund only once and preserves preexisting balances", async () => {
    await deliver("purchase")
    for (const id of ["refund", "same-refund"]) {
      await handleBillingEvent(
        { id, type: "charge.refunded", processor: "stripe" },
        { object: { payment_intent: pack.payment_intent, refunded: true } },
      )
    }
    expect(await db.select().from(packPurchases)).toMatchObject([{ refunded: true }])
    expect(await balances()).toEqual(prior)
    expect(await adventures()).toEqual(saved)
  })

  it("reads scheduled and effective cancellations from synced rows without erasing banked turns", async () => {
    await deliver("purchase")
    // Represent provider synchronization locally. The plugin is outside this test.
    await db.insert(subscription).values({
      id: "fixture-plan",
      referenceId: "mira",
      plan: "medium",
      status: "active",
      cancelAtPeriodEnd: true,
    })
    expect(await getUserTier("mira")).toBe("medium")
    expect(await getUserTier("orin")).toBe("free")
    await db
      .update(subscription)
      .set({ status: "canceled" })
      .where(eq(subscription.id, "fixture-plan"))
    expect(await getUserTier("mira")).toBe("free")
    expect(await balances()).toEqual(paid)
    expect(await adventures()).toEqual(saved)
  })
})
