/** Whole-dollar amounts in published legal copy → two decimals (e.g. $6 → $6.00). */
export function formatWholeDollarAmountsInLegalText(text: string): string {
  return text.replace(/\$(\d+)(?![\d.,])/g, (_, digits: string) => {
    const n = Number(digits)
    if (!Number.isFinite(n)) return `$${digits}`
    return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  })
}