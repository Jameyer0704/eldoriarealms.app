import { catalogItemById } from "@/lib/game/items/catalog"
import type { CombatGearItem, CombatLootItem } from "@/lib/game/combat/types"

export const DEFAULT_VICTORY_REWARD = {
  xp: 100,
  gold: 8,
  itemId: "i_salt_glass_bead",
} as const

export function victoryLoot(): { loot: CombatLootItem[]; gold: number; xp: number } {
  const catalog = catalogItemById(DEFAULT_VICTORY_REWARD.itemId)
  const loot: CombatLootItem[] = [
    {
      id: DEFAULT_VICTORY_REWARD.itemId,
      name: catalog?.name ?? "Salt glass bead",
      itemType: catalog?.kind ?? "gear",
      quantity: 1,
    },
  ]
  return { loot, gold: DEFAULT_VICTORY_REWARD.gold, xp: DEFAULT_VICTORY_REWARD.xp }
}

export function applyLootToInventory(
  inventory: CombatGearItem[],
  loot: CombatLootItem[],
): CombatGearItem[] {
  const next = inventory.map((item) => ({ ...item }))
  for (const drop of loot) {
    const existing = next.find((item) => item.id === drop.id || item.name === drop.name)
    if (existing) {
      existing.quantity = (existing.quantity ?? 1) + drop.quantity
      continue
    }
    next.push({
      id: drop.id,
      name: drop.name,
      itemType: drop.itemType,
      equipped: false,
      quantity: drop.quantity,
      healExpr: drop.itemType === "potion" ? "2d4+2" : undefined,
    })
  }
  return next
}
