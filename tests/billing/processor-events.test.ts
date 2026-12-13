import { describe, it, expect, vi, beforeEach } from "vitest"

const { insertMock, transactionMock } = vi.hoisted(() => ({
  insertMock: vi.fn(),
  transactionMock: vi.fn(),
}))

vi.mock("@/lib/db/index", () => ({
  db: {
    insert: () => ({
      values: () => ({
        onConflictDoNothing: () => ({
          returning: insertMock,
        }),
      }),
    }),
    delete: () => ({
      where: vi.fn(),
    }),
    transaction: transactionMock,
    select: () => ({
      from: () => ({
        where: () => Promise.resolve([]),
      }),
    }),
  },
}))

vi.mock("@/lib/email", () => ({
  sendEmail: vi.fn(),
  actionEmailHtml: (t: string) => t,
}))

vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const recordRevenueLedgerEntries = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock("@/lib/billing/revenue-ledger", () => ({
  recordRevenueLedgerEntries,
}))

import { handleBillingEvent } from "@/lib/billing/processor"

describe("handleBillingEvent", () => {
  beforeEach(() => {
    insertMock.mockReset()
    transactionMock.mockReset()
    insertMock.mockResolvedValue([{ id: "new" }])
  })

  it("acks invoice.paid without throwing (annual renewal)", async () => {
    await expect(
      handleBillingEvent(
        { id: "evt_invoice_1", type: "invoice.paid", processor: "stripe" },
        {
          object: {
            billing_reason: "subscription_cycle",
            subscription: "sub_123",
            lines: { data: [{ price: { recurring: { interval: "year" } } }] },
          },
        },
      ),
    ).resolves.toBeUndefined()
    expect(recordRevenueLedgerEntries).toHaveBeenCalledWith(
      { id: "evt_invoice_1", type: "invoice.paid" },
      expect.objectContaining({
        billing_reason: "subscription_cycle",
      }),
    )
  })

  it("dedupes identical event ids", async () => {
    insertMock.mockResolvedValueOnce([{ id: "new" }]).mockResolvedValueOnce([])
    await handleBillingEvent({ id: "evt_dup", type: "invoice.paid", processor: "stripe" }, {})
    await handleBillingEvent({ id: "evt_dup", type: "invoice.paid", processor: "stripe" }, {})
    expect(insertMock).toHaveBeenCalledTimes(2)
  })

  it("handles charge.refunded when no pack row exists", async () => {
    transactionMock.mockImplementation(async (fn: (tx: unknown) => Promise<void>) =>
      fn({
        select: () => ({
          from: () => ({
            where: () => [],
          }),
        }),
        update: () => ({ set: () => ({ where: () => [] }) }),
      }),
    )
    await expect(
      handleBillingEvent(
        { id: "evt_refund_1", type: "charge.refunded", processor: "stripe" },
        { object: { payment_intent: "pi_test" } },
      ),
    ).resolves.toBeUndefined()
  })
})