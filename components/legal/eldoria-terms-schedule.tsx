import { getEffectiveTurnPack, PLANS } from "@/lib/billing/plans"

function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function EldoriaTermsSchedule() {
  const pack = getEffectiveTurnPack()
  return (
    <section className="space-y-3">
      <h2>Product schedule (pricing at checkout)</h2>
      <p className="text-sm text-muted-foreground">
        Yearly plans are billed at ten months of the monthly price (two months free). Turn allowance still refills each
        calendar month.
      </p>
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="py-2 pr-2">Plan</th>
            <th className="py-2 pr-2">Per month</th>
            <th className="py-2 pr-2">Per year</th>
            <th className="py-2">AI turns / month</th>
          </tr>
        </thead>
        <tbody>
          {PLANS.map((plan) => (
            <tr key={plan.id} className="border-b border-border/60">
              <td className="py-2 pr-2">{plan.name}</td>
              <td className="py-2 pr-2">${formatUsd(plan.priceUsd)}</td>
              <td className="py-2 pr-2">${formatUsd(plan.annualPriceUsd)}</td>
              <td className="py-2">{plan.aiTurnsPerMonth.toLocaleString()}</td>
            </tr>
          ))}
          <tr>
            <td className="py-2 pr-2">{pack.name}</td>
            <td className="py-2 pr-2">${formatUsd(pack.priceUsd)} once</td>
            <td className="py-2 pr-2">—</td>
            <td className="py-2">{pack.turns} turns</td>
          </tr>
        </tbody>
      </table>
    </section>
  )
}