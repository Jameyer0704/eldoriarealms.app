import type { ItemRarity } from "@/lib/game/items/types"

/** Lyra tokens from items-catalog.md §2. */
export const RARITY_COLOR_TOKEN: Record<ItemRarity, string> = {
  common: "--el-text",
  uncommon: "--el-teal",
  rare: "--el-moon",
  epic: "--el-rose",
  legendary: "--el-gold",
  boss_drop: "--el-gold",
}

export interface RarityBand {
  minGp: number
  maxGp: number
  maxDicePerBonus: number
  unsellable: boolean
}

export const RARITY_BANDS: Record<ItemRarity, RarityBand> = {
  common: { minGp: 5, maxGp: 25, maxDicePerBonus: 1, unsellable: false },
  uncommon: { minGp: 30, maxGp: 80, maxDicePerBonus: 1, unsellable: false },
  rare: { minGp: 90, maxGp: 220, maxDicePerBonus: 2, unsellable: false },
  epic: { minGp: 250, maxGp: 500, maxDicePerBonus: 2, unsellable: false },
  legendary: { minGp: 0, maxGp: 0, maxDicePerBonus: 3, unsellable: true },
  boss_drop: { minGp: 0, maxGp: 0, maxDicePerBonus: 3, unsellable: true },
}

export function isUnsellableRarity(rarity: ItemRarity): boolean {
  return RARITY_BANDS[rarity].unsellable
}