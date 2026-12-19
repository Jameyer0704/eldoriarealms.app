export * from "@/lib/game/items/types"
export * from "@/lib/game/items/rarity"
export * from "@/lib/game/items/tags"
export * from "@/lib/game/items/dice-cap"
export {
  ITEM_CATALOG,
  catalogItemById,
  allCatalogItemIds,
  catalogItemsByRegion,
  validateCatalogIntegrity,
  lootTableByRarity,
} from "@/lib/game/items/catalog"
export {
  equippedItemIds,
  sumEquipmentBonuses,
  resolveCheckDiceBonuses,
  canEquipInSlot,
  applyLoadoutItem,
  skillScopeFromLabel,
} from "@/lib/game/items/equipment"
export { listPriceGp, shopPriceGp, buyPriceWithinBand } from "@/lib/game/items/shop"
export { rollRarity, rollLootItemId, rollBossLootItemId, DEFAULT_LOOT_WEIGHTS } from "@/lib/game/items/loot"
export {
  stackLimitFor,
  canStackItems,
  addToStacks,
  totalCarriedWeight,
  consumableBuffBonus,
  DEFAULT_STACK_LIMIT,
} from "@/lib/game/items/inventory"