import { beforeEach, expect, it, vi } from "vitest"
import {
  annualRenewalNoticeEventId,
  sendDueAnnualRenewalNotices,
} from "@/lib/billing/annual-renewal-notices"

// Evaluate the notice query against synthetic rows only. A unique event ID
// synchronously reserves one delivery even while the mock mailer is pending.
const now = new Date("2026-01-01T12:00:00Z")
const days = (n: number) => new Date(now.getTime() + n * 86_400_000)
const annual = {
  stripeSubscriptionId: "fixture",
  plan: "basic_annual",
  email: "hero@example.test",
  periodEnd: days(35),
  status: "active",
  cancelAtPeriodEnd: false,
}
type Row = typeof annual
type Filter = (row: Partial<Row> & { id?: string }) => boolean
const fixture = vi.hoisted(() => ({
  rows: [] as Row[],
  events: new Set<string>(),
  mail: vi.fn(),
}))

vi.mock("@/lib/email", () => ({
  sendEmail: fixture.mail,
  lifecycleOrigin: () => "https://example.test",
}))
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn() } }))
vi.mock("@/lib/billing/plans", () => ({ getPlan: () => ({ name: "Basic", annualPriceUsd: 70 }) }))
vi.mock("@/lib/db/schema", () => ({
  subscription: {
    plan: "plan",
    periodEnd: "periodEnd",
    status: "status",
    stripeSubscriptionId: "stripeSubscriptionId",
    cancelAtPeriodEnd: "cancelAtPeriodEnd",
    referenceId: "referenceId",
  },
  user: { id: "id", email: "email" },
  billingEvents: { id: "id" },
}))
vi.mock("drizzle-orm", () => ({
  and:
    (...checks: Filter[]) =>
    (row: Row) =>
      checks.every((check) => check(row)),
  eq:
    (key: keyof Row | "id", value: unknown): Filter =>
    (row) =>
      row[key] === value,
  gte: (key: "periodEnd", date: Date) => (row: Row) => row[key] >= date,
  lte: (key: "periodEnd", date: Date) => (row: Row) => row[key] <= date,
}))
vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => ({
      from: () => ({
        innerJoin: () => ({ where: (check: Filter) => fixture.rows.filter(check) }),
        where: (check: Filter) => [...fixture.events].map((id) => ({ id })).filter(check),
      }),
    }),
    insert: () => ({
      values: ({ id }: { id: string }) => {
        const inserted = !fixture.events.has(id)
        fixture.events.add(id)
        return { onConflictDoNothing: () => ({ returning: () => (inserted ? [{ id }] : []) }) }
      },
    }),
    delete: () => ({
      where: (check: Filter) => {
        for (const id of fixture.events) if (check({ id })) fixture.events.delete(id)
      },
    }),
  },
}))

beforeEach(() => {
  fixture.events.clear()
  fixture.rows = [{ ...annual }]
  fixture.mail.mockReset().mockResolvedValue(true)
})

it("only notifies annual plans still renewing in the inclusive window", async () => {
  fixture.rows = [
    { ...annual, periodEnd: days(30) },
    { ...annual, periodEnd: days(45) },
    { ...annual, periodEnd: days(29) },
    { ...annual, periodEnd: days(46) },
    { ...annual, status: "canceled" },
    { ...annual, status: "past_due" },
    { ...annual, plan: "basic" },
    { ...annual, plan: "unknown_annual" },
    { ...annual, email: " " },
    { ...annual, stripeSubscriptionId: "" },
  ]
  expect((await sendDueAnnualRenewalNotices(now)).sent).toBe(2)
  expect(fixture.mail).toHaveBeenCalledTimes(2)
  expect(fixture.mail).toHaveBeenCalledWith(
    expect.objectContaining({
      to: annual.email,
      html: expect.stringContaining("https://example.test/account"),
    }),
  )
})

it("excludes an active subscription scheduled to cancel at period end", async () => {
  fixture.rows[0].cancelAtPeriodEnd = true
  expect((await sendDueAnnualRenewalNotices(now)).sent).toBe(0)
  expect(fixture.mail).not.toHaveBeenCalled()
  expect(fixture.events.size).toBe(0)
})

it("deduplicates concurrent and repeated attempts, allowing a later renewal", async () => {
  const send = () => sendDueAnnualRenewalNotices(now)
  const runs = await Promise.all([send(), send()])
  expect(runs[0].sent + runs[1].sent).toBe(1)
  expect((await send()).sent).toBe(0)
  expect(fixture.mail).toHaveBeenCalledTimes(1)
  expect(
    fixture.events.has(annualRenewalNoticeEventId(annual.stripeSubscriptionId, annual.periodEnd)),
  ).toBe(true)
  fixture.rows[0].periodEnd = days(400)
  expect((await sendDueAnnualRenewalNotices(days(365))).sent).toBe(1)
  expect(fixture.mail).toHaveBeenCalledTimes(2)
})

it("retries a failed delivery without disturbing a previously completed notice", async () => {
  const prior = annualRenewalNoticeEventId("prior", annual.periodEnd)
  fixture.events.add(prior)
  fixture.rows.push({ ...annual, stripeSubscriptionId: "prior" })
  fixture.mail.mockResolvedValueOnce(false)
  expect((await sendDueAnnualRenewalNotices(now)).sent).toBe(0)
  expect([...fixture.events]).toEqual([prior])
  expect((await sendDueAnnualRenewalNotices(now)).sent).toBe(1)
  expect((await sendDueAnnualRenewalNotices(now)).sent).toBe(0)
  expect(fixture.mail).toHaveBeenCalledTimes(2)
})

it("releases the claim if the mailer throws", async () => {
  fixture.mail.mockRejectedValueOnce(new Error("Offline mailer"))
  await expect(sendDueAnnualRenewalNotices(now)).rejects.toThrow("Offline mailer")
  expect(fixture.events.size).toBe(0)
  expect((await sendDueAnnualRenewalNotices(now)).sent).toBe(1)
})
