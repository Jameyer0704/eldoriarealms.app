import { catalogItemById, lootTableByRarity } from "@/lib/game/items/catalog"
import type { ItemRarity } from "@/lib/game/items/types"

export interface Rng {
  next(): number
}

export const DEFAULT_LOOT_WEIGHTS: Record<ItemRarity, number> = {
  common: 65,
  uncommon: 26,
  rare: 8,
  epic: 1,
  legendary: 0,
  boss_drop: 0,
}

export function rollRarity(weights: Record<ItemRarity, number>, rng: Rng): ItemRarity {
  const entries = (Object.keys(weights) as ItemRarity[]).filter(
    (r) => Number.isFinite(weights[r]) && weights[r] > 0,
  )
  const total = entries.reduce((s, r) => s + weights[r], 0)
  let pick = rng.next() * total
  for (const r of entries) {
    pick -= weights[r]
    if (pick < 0) return r
  }
  return entries[entries.length - 1] ?? "common"
}

export function rollLootItemId(
  rng: Rng,
  options?: {
    regionId?: string
    level?: number
    weights?: Partial<Record<ItemRarity, number>>
  },
): string | null {
  // Move five points out of common at each proficiency tier. Scripted rewards
  // (no gold value) stay out of ordinary drops even in a sparse regional table.
  const tier = Math.max(0, Math.min(4, Math.floor(((options?.level || 1) - 1) / 4)))
  const weights = {
    ...DEFAULT_LOOT_WEIGHTS,
    common: DEFAULT_LOOT_WEIGHTS.common - 5 * tier,
    rare: DEFAULT_LOOT_WEIGHTS.rare + 4 * tier,
    epic: DEFAULT_LOOT_WEIGHTS.epic + tier,
    ...options?.weights,
  }
  const table = lootTableByRarity(options?.regionId?.replaceAll("-", "_"))
  for (const rarity of Object.keys(weights) as ItemRarity[]) {
    table[rarity] = table[rarity]?.filter((id) => catalogItemById(id)?.valueGp != null)
    if (!table[rarity]?.length) weights[rarity] = 0
  }
  if (!Object.values(weights).some((weight) => Number.isFinite(weight) && weight > 0)) return null
  const pool = table[rollRarity(weights, rng)]!
  const idx = Math.floor(rng.next() * pool.length)
  return pool[idx] ?? null
}

/** Favor a regional boss drop. Fall back to the best available regular tier. */
export function rollBossLootItemId(rng: Rng, regionId: string): string | null {
  const table = lootTableByRarity(regionId.replaceAll("-", "_"))
  const pool = table.boss_drop ?? table.epic ?? table.rare
  if (!pool?.length) return null
  return pool[Math.floor(rng.next() * pool.length)] ?? null
}
