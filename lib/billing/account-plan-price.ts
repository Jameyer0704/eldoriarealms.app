export function accountPlanPriceLabel(input: {
  priceUsd: number
  annualPriceUsd: number
  interval: "month" | "year"
}): string {
  const amount = input.interval === "year" ? input.annualPriceUsd : input.priceUsd
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return input.interval === "year" ? `$${formatted}/year` : `$${formatted}/month`
}
