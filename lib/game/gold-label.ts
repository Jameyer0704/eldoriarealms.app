/** One player-facing gold label. Display only. */
export const GOLD_UNIT_TIP = "Gold is the coin you spend. 1 gold is 1 gp."

export function formatGoldLabel(amount: number): string {
  const gold = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0
  return `${gold} gold`
}
