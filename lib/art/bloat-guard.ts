export const ART_INLINE_MAX_BYTES = 200_000
export const ART_POSTGRES_BUDGET_BYTES = 40_000_000
export const ART_WEBP_QUALITY_STEPS = [80, 60, 40] as const

export interface ArtFootprint {
  assetKey: string
  createdAt: number
  byteSize: number
}

/** Returns asset keys to delete (oldest first) until inline sum fits the budget. */
export function planStalePrune(rows: ArtFootprint[], budgetBytes = ART_POSTGRES_BUDGET_BYTES): string[] {
  const total = rows.reduce((sum, r) => sum + r.byteSize, 0)
  if (total <= budgetBytes) return []

  const sorted = [...rows].sort((a, b) => a.createdAt - b.createdAt)
  let remaining = total
  const keys: string[] = []
  for (const row of sorted) {
    if (remaining <= budgetBytes) break
    keys.push(row.assetKey)
    remaining -= row.byteSize
  }
  return keys
}