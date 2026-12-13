export function formatUsdFromCents(cents: number): string {
  const sign = cents < 0 ? "-" : ""
  const abs = Math.abs(cents)
  const dollars = Math.floor(abs / 100)
  const frac = abs % 100
  return `${sign}$${dollars}.${frac.toString().padStart(2, "0")}`
}