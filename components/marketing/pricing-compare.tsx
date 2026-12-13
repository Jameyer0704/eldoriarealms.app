import type { BillingInterval } from "@/lib/billing/plan-ids"
import type { PricingComparison } from "@/lib/pricing/faq"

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
      <div className="space-y-3 md:hidden reveal reveal-4">
        <h2 className="font-display text-lg text-gilt mb-2">Compare plans</h2>
        {model.columns.map((column) => (
          <section key={column.id} className="panel-ornate min-w-0 p-4">
            <h3 className="font-display text-lg">{column.name}</h3>
            <p className="text-base mb-3">{priceFor(column)}</p>
            <dl className="space-y-0">
              {model.rows.map((row) => (
                <div
                  key={row.id}
                  className="flex min-h-[44px] items-center justify-between gap-3 border-b border-border/30 last:border-0"
                >
                  <dt className="min-w-0 break-words text-base text-muted-foreground">{row.label}</dt>
                  <dd className="shrink-0 text-base">{column.cells[row.id]}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <div className="hidden md:block overflow-x-auto panel-ornate p-4 sm:p-6 reveal reveal-4">
        <h2 className="font-display text-lg text-gilt mb-4">Compare plans</h2>
        <table className="w-full text-base">
          <thead>
            <tr className="border-b border-border/60">
              <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Included</th>
              {model.columns.map((column) => (
                <th key={column.id} className="text-center py-2 px-2 font-display text-gilt">
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border/40">
              <td className="py-2 pr-4 text-muted-foreground">Price</td>
              {model.columns.map((column) => (
                <td key={column.id} className="text-center py-2 px-2">
                  {priceFor(column)}
                </td>
              ))}
            </tr>
            {model.rows.map((row) => (
              <tr key={row.id} className="border-b border-border/40">
                <td className="py-2 pr-4 text-muted-foreground">{row.label}</td>
                {model.columns.map((column) => (
                  <td key={column.id} className="text-center py-2 px-2">
                    {column.cells[row.id]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}