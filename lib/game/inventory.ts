import type { InventoryItem } from "@/lib/types"

/**
 * Compute the effective Armor Class by adding the armor_bonus of every
 * *equipped* item to the character's base AC.
 *
 * Unequipped items, weapons, and potions that happen to have an armor_bonus
 * set (e.g. ring of protection stored but not worn) are intentionally ignored.
 */
export function effectiveArmorClass(baseAC: number, items: InventoryItem[]): number {
  const bonus = items
    .filter((item) => item.is_equipped && item.armor_bonus > 0)
    .reduce((sum, item) => sum + item.armor_bonus, 0)
  return baseAC + bonus
}
