import { lootTableByRarity } from "@/lib/game/items/catalog"
import type { ItemRarity } from "@/lib/game/items/types"

export interface Rng {
  next(): number
}

export const DEFAULT_LOOT_WEIGHTS: Record<ItemRarity, number> = {
  common: 50,
  uncommon: 28,
  rare: 14,
  epic: 6,
  legendary: 1,
  boss_drop: 0,
}

export function rollRarity(
  weights: Record<ItemRarity, number>,
  rng: Rng,
): ItemRarity {
  const entries = (Object.keys(weights) as ItemRarity[]).filter((r) => weights[r] > 0)
  const total = entries.reduce((s, r) => s + weights[r], 0)
  let pick = rng.next() * total
  for (const r of entries) {
    pick -= weights[r]
    if (pick <= 0) return r
  }
  return entries[entries.length - 1] ?? "common"
}

export function rollLootItemId(
  rng: Rng,
  options?: {
    regionId?: string
    weights?: Partial<Record<ItemRarity, number>>
  },
): string | null {
  const weights = { ...DEFAULT_LOOT_WEIGHTS, ...options?.weights }
  const rarity = rollRarity(weights, rng)
  const table = lootTableByRarity(options?.regionId)
  const pool = table[rarity] ?? []
  if (!pool.length) return null
  const idx = Math.floor(rng.next() * pool.length)
  return pool[idx] ?? null
}

/** Boss chest — only boss_drop + epic/rare from region. */
export function rollBossLootItemId(rng: Rng, regionId: string): string | null {
  const table = lootTableByRarity(regionId)
  const pool = [...(table.boss_drop ?? []), ...(table.epic ?? []), ...(table.rare ?? [])]
  if (!pool.length) return null
  return pool[Math.floor(rng.next() * pool.length)] ?? null
}