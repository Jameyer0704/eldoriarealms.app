"use client"

import { formatUsdFromCents } from "@/lib/affiliates/format"
import type { AffiliateMonthRow } from "@/lib/affiliates/queries"

function statusLabel(status: AffiliateMonthRow["status"]): string {
  switch (status) {
    case "pending":
      return "In hold"
    case "payable":
      return "Payable"
    case "paid":
      return "Paid"
    case "clawed_back":
      return "Adjusted"
    default:
      return status
  }
}

function MonthPlayers({ month }: { month: AffiliateMonthRow }) {
  return (
    <div className="space-y-3 mt-3">
      {month.players.map((p) => (
        <div key={p.label} className="rounded-lg border border-primary/10 p-3 text-sm space-y-1">
          <p className="font-medium text-foreground">{p.label}</p>
          <p className="text-muted-foreground">
            Gross {formatUsdFromCents(p.grossExTaxCents)} · Processing {formatUsdFromCents(p.processingCents)} · AI{" "}
            {formatUsdFromCents(p.aiCostCents)} · Net {formatUsdFromCents(p.netProfitCents)} · Share{" "}
            <span className="text-gilt">{formatUsdFromCents(p.commissionCents)}</span>
          </p>
          {p.carryForwardOutCents !== 0 && (
            <p className="text-xs text-muted-foreground">Carry forward {formatUsdFromCents(p.carryForwardOutCents)}</p>
          )}
          {p.freeTierCapApplied && (
            <p className="text-xs text-muted-foreground">Free-player AI cost is capped at $3 this month.</p>
          )}
        </div>
      ))}
    </div>
  )
}

export function StatementCards({ months }: { months: AffiliateMonthRow[] }) {
  if (months.length === 0) {
    return <p className="text-sm text-muted-foreground">No monthly statements yet.</p>
  }

  return (
    <section className="space-y-6">
      <h2 className="font-display text-xl text-gilt">Monthly breakdown</h2>
      <p className="text-sm text-muted-foreground">
        Each player is calculated separately. A negative month for one player does not reduce another player&apos;s share.
      </p>

      <div className="md:hidden space-y-4">
        {months.map((m) => (
          <div key={m.yearMonth} className="panel-ornate p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="font-display text-lg">{m.yearMonth}</span>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">{statusLabel(m.status)}</span>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <h3 className="sr-only">Totals</h3>
              <div>
                <dt className="text-muted-foreground">Gross revenue</dt>
                <dd>{formatUsdFromCents(m.grossExTaxCents)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Processing</dt>
                <dd>
                  {formatUsdFromCents(m.stripeFeeCents + m.refundCents + m.disputeCents + m.disputeFeeCents)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">AI costs</dt>
                <dd>{formatUsdFromCents(m.aiCostCents)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Net profit</dt>
                <dd>{formatUsdFromCents(m.netProfitCents)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Your share</dt>
                <dd className="font-display text-xl text-gilt">{formatUsdFromCents(m.commissionCents)}</dd>
              </div>
            </dl>
            <MonthPlayers month={m} />
          </div>
        ))}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-muted-foreground border-b border-primary/15">
              <th className="py-2 pr-3">Month</th>
              <th className="py-2 pr-3">Gross revenue</th>
              <th className="py-2 pr-3">Fees, refunds & disputes</th>
              <th className="py-2 pr-3">AI costs</th>
              <th className="py-2 pr-3">Net profit</th>
              <th className="py-2 pr-3">Your share</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.yearMonth} className="border-b border-primary/10 align-top">
                <td className="py-3 pr-3 font-medium">{m.yearMonth}</td>
                <td className="py-3 pr-3">{formatUsdFromCents(m.grossExTaxCents)}</td>
                <td className="py-3 pr-3">
                  {formatUsdFromCents(m.stripeFeeCents + m.refundCents + m.disputeCents + m.disputeFeeCents)}
                </td>
                <td className="py-3 pr-3">{formatUsdFromCents(m.aiCostCents)}</td>
                <td className="py-3 pr-3">{formatUsdFromCents(m.netProfitCents)}</td>
                <td className="py-3 pr-3 text-gilt font-medium">{formatUsdFromCents(m.commissionCents)}</td>
                <td className="py-3">{statusLabel(m.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {months.map((m) => (
          <div key={`players-${m.yearMonth}`} className="mt-4 panel-ornate p-4">
            <p className="font-display text-sm mb-2">{m.yearMonth} — players</p>
            <MonthPlayers month={m} />
          </div>
        ))}
      </div>
    </section>
  )
}