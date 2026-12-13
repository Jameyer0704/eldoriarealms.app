import { describe, expect, it } from "vitest"
import { draftsFromStripeEvent, sumBalanceTransactionFees } from "@/lib/billing/revenue-ledger-math"

describe("sumBalanceTransactionFees", () => {
  it("sums expanded dispute fees and ignores bare ids", () => {
    expect(sumBalanceTransactionFees([{ fee: 1500 }, { fee: 0 }])).toBe(1500)
    expect(sumBalanceTransactionFees(["txn_1"])).toBeNull()
  })
})

describe("draftsFromStripeEvent", () => {
  it("ignores subscription checkout sessions", () => {
    expect(
      draftsFromStripeEvent({
        eventId: "evt_1",
        eventType: "checkout.session.completed",
        object: {
          mode: "subscription",
          payment_status: "paid",
          amount_total: 4500,
        },
      }),
    ).toEqual([])
  })

  it("records paid one-time checkout charges", () => {
    const drafts = draftsFromStripeEvent({
      eventId: "evt_cs",
      eventType: "checkout.session.completed",
      object: {
        mode: "payment",
        payment_status: "paid",
        amount_total: 600,
        currency: "usd",
        id: "cs_123",
        metadata: { userId: "user_1" },
      },
    })
    expect(drafts).toHaveLength(1)
    expect(drafts[0]?.eventType).toBe("charge")
    expect(drafts[0]?.grossCents).toBe(600)
    expect(drafts[0]?.userIdHint).toBe("user_1")
  })

  it("emits refund deltas from cumulative amount_refunded", () => {
    const first = draftsFromStripeEvent({
      eventId: "evt_r1",
      eventType: "charge.refunded",
      object: { id: "ch_1", amount_refunded: 1000, currency: "usd" },
      priorRefundedCents: 0,
    })
    expect(first[0]?.grossCents).toBe(1000)

    const second = draftsFromStripeEvent({
      eventId: "evt_r2",
      eventType: "charge.refunded",
      object: { id: "ch_1", amount_refunded: 2500, currency: "usd" },
      priorRefundedCents: 1000,
    })
    expect(second[0]?.grossCents).toBe(1500)
  })

  it("maps dispute.closed won and lost", () => {
    const won = draftsFromStripeEvent({
      eventId: "evt_dw",
      eventType: "charge.dispute.closed",
      object: { id: "dp_1", status: "won", amount: 4500, currency: "usd" },
    })
    expect(won[0]?.eventType).toBe("dispute_won")
    expect(won[0]?.grossCents).toBe(4500)

    const lost = draftsFromStripeEvent({
      eventId: "evt_dl",
      eventType: "charge.dispute.closed",
      object: { id: "dp_2", status: "lost", amount: 4500, currency: "usd" },
    })
    expect(lost[0]?.eventType).toBe("dispute_lost")
  })

  it("returns no draft for ignored event types", () => {
    expect(
      draftsFromStripeEvent({
        eventId: "evt_x",
        eventType: "invoice.payment_failed",
        object: { id: "in_1" },
      }),
    ).toEqual([])
  })
})