import type { BillingInterval } from "@/lib/billing/plan-ids"
import type { PricingComparison } from "@/lib/pricing/faq"

function ComparisonCard({
  column,
  rows,
  priceLabel,
  stacked = false,
}: {
  column: PricingComparison["columns"][number]
  rows: PricingComparison["rows"]
  priceLabel: string
  stacked?: boolean
}) {
  return (
    <section className="panel-ornate min-w-0 p-4">
      <h3 className="font-display text-lg">{column.name}</h3>
      <p className="text-base mb-3">{priceLabel}</p>
      <dl className="space-y-0">
        {rows.map((row) => (
          <div
            key={row.id}
            className={
              stacked
                ? "flex min-h-[44px] flex-col justify-center gap-1 border-b border-border/30 py-2 last:border-0"
                : "flex min-h-[44px] items-center justify-between gap-3 border-b border-border/30 last:border-0"
            }
          >
            <dt className="min-w-0 break-words text-base text-muted-foreground">{row.label}</dt>
            <dd className="shrink-0 text-base">{column.cells[row.id]}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function PricingCompare({
  model,
  interval,
}: {
  model: PricingComparison
  interval: BillingInterval
}) {
  const priceFor = (column: PricingComparison["columns"][number]) =>
    interval === "year" ? column.annualPriceLabel : column.monthlyPriceLabel

  return (
    <>
      <div className="space-y-3 lg:hidden reveal reveal-4">
        <h2 className="font-display text-lg text-gilt mb-2">Compare plans</h2>
        {model.columns.map((column) => (
          <ComparisonCard
            key={column.id}
            column={column}
            rows={model.rows}
            priceLabel={priceFor(column)}
          />
        ))}
      </div>

      <div className="hidden lg:grid lg:grid-cols-4 gap-3 reveal reveal-4">
        <h2 className="col-span-4 font-display text-lg text-gilt mb-1">Compare plans</h2>
        {model.columns.map((column) => (
          <ComparisonCard
            key={column.id}
            column={column}
            rows={model.rows}
            priceLabel={priceFor(column)}
            stacked
          />
        ))}
      </div>
    </>
  )
}
