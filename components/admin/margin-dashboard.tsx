import { formatUsdFromCents } from "@/lib/affiliates/format"
import type { MarginDashboard } from "@/lib/billing/margin-query"
import type { DailySpendView } from "@/lib/billing/spend-breaker"

function SummaryTile({ label, cents, sub }: { label: string; cents: number; sub?: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card/50 p-3 min-w-0">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="text-lg font-display text-gilt tabular-nums">{formatUsdFromCents(cents)}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  )
}

export function MarginDashboardView({
  data,
  breaker,
}: {
  data: MarginDashboard
  breaker: DailySpendView
}) {
  const negatives = data.cohorts.filter((c) => c.negative)
  const totals = data.totals

  return (
    <div className="space-y-6 min-w-0">
      <section className="panel-ornate p-4 min-w-0">
        <h2 className="font-display text-sm text-gilt mb-3">Today&apos;s AI spend</h2>
        {breaker.unavailable ? (
          <p className="text-sm text-muted-foreground">Daily spend is unavailable right now.</p>
        ) : (
          <div className="space-y-2 text-sm">
            <p>
              All players: {formatUsdFromCents(breaker.globalCents)} of{" "}
              {formatUsdFromCents(breaker.globalCapCents)}
            </p>
            <p>
              Free and guest pool: {formatUsdFromCents(breaker.freeCents)} of{" "}
              {formatUsdFromCents(breaker.freeCapCents)}
            </p>
            {breaker.globalTripped && (
              <p role="status" className="text-destructive">
                Global cap is on. New AI calls are paused.
              </p>
            )}
            {breaker.freeTripped && !breaker.globalTripped && (
              <p role="status" className="text-muted-foreground">
                Free-tier cap is on. Subscribers still play.
              </p>
            )}
          </div>
        )}
      </section>

      {negatives.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 space-y-1"
        >
          <h2 className="text-sm font-semibold text-destructive">Negative margin</h2>
          {negatives.map((c) => (
            <p key={`${c.tier}-${c.contentMode}-${c.source}`} className="text-sm">
              {c.tier} · {c.contentMode} · {c.source}: {formatUsdFromCents(c.netProfitCents)}
            </p>
          ))}
        </div>
      )}

      {totals ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SummaryTile label="Gross" cents={totals.grossExTaxCents} />
            <SummaryTile label="Stripe fees" cents={totals.stripeFeeCents} />
            <SummaryTile label="Refunds" cents={totals.refundCents} />
            <SummaryTile
              label="Disputes"
              cents={totals.disputeCents}
              sub={`fees ${formatUsdFromCents(totals.disputeFeeCents)}`}
            />
            <SummaryTile label="AI spend" cents={totals.aiCostCents} />
            <SummaryTile
              label="Net"
              cents={totals.netProfitCents}
              sub={
                totals.grossMarginBps === null
                  ? "—"
                  : `${(totals.grossMarginBps / 100).toFixed(1)}%`
              }
            />
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">No revenue or AI spend in this month.</p>
      )}

      <div className="space-y-3">
        {data.cohorts.map((c) => (
          <article key={`${c.tier}-${c.contentMode}-${c.source}`} className="panel-ornate p-4 min-w-0">
            <h3 className="font-display text-lg text-gilt mb-3 truncate">
              {c.tier} · {c.contentMode} · {c.source}
            </h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <Stat label="Gross" cents={c.grossExTaxCents} />
              <Stat label="Stripe fees" cents={c.stripeFeeCents} />
              <Stat label="Refunds" cents={c.refundCents} />
              <Stat label="Disputes" cents={c.disputeCents} />
              <Stat label="AI spend" cents={c.aiCostCents} />
              <Stat label="Net" cents={c.netProfitCents} />
            </dl>
            <p className="text-xs text-muted-foreground mt-2">
              Margin{" "}
              {c.grossMarginBps === null ? "—" : `${(c.grossMarginBps / 100).toFixed(1)}%`}
            </p>
          </article>
        ))}
      </div>
    </div>
  )
}

function Stat({ label, cents }: { label: string; cents: number }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums font-medium">{formatUsdFromCents(cents)}</dd>
    </>
  )
}