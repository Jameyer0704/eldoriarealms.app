import { HARBOR_CATALOG } from "@/lib/game/items/catalog-harbor"
import { REALM_CATALOG } from "@/lib/game/items/catalog-realm"
import { isUnsellableRarity, RARITY_BANDS } from "@/lib/game/items/rarity"
import type { CatalogItem, ItemRarity } from "@/lib/game/items/types"

export const ITEM_CATALOG: readonly CatalogItem[] = [...HARBOR_CATALOG, ...REALM_CATALOG]

const byId = new Map(ITEM_CATALOG.map((item) => [item.id, item]))

export function catalogItemById(id: string): CatalogItem | undefined {
  return byId.get(id)
}

export function allCatalogItemIds(): string[] {
  return ITEM_CATALOG.map((i) => i.id)
}

export function catalogItemsByRegion(regionId: string): CatalogItem[] {
  return ITEM_CATALOG.filter((i) => i.regionId === regionId)
}

export interface CatalogIntegrityIssue {
  itemId: string
  message: string
}

export function validateCatalogIntegrity(): CatalogIntegrityIssue[] {
  const issues: CatalogIntegrityIssue[] = []
  const seen = new Set<string>()

  for (const item of ITEM_CATALOG) {
    if (seen.has(item.id)) {
      issues.push({ itemId: item.id, message: "Duplicate catalog id" })
    }
    seen.add(item.id)

    if (!item.name.trim()) {
      issues.push({ itemId: item.id, message: "Missing name" })
    }

    if (item.passiveEffect && item.passiveEffect.length > 120) {
      issues.push({ itemId: item.id, message: "passiveEffect exceeds 120 chars" })
    }

    for (const bonus of item.diceBonuses ?? []) {
      const band = RARITY_BANDS[item.rarity]
      if (bonus.bonus > band.maxDicePerBonus + 1) {
        issues.push({
          itemId: item.id,
          message: `Dice bonus +${bonus.bonus} high for ${item.rarity}`,
        })
      }
    }

    if (isUnsellableRarity(item.rarity) && item.valueGp !== null) {
      issues.push({ itemId: item.id, message: "Legendary/boss_drop must be unsellable (valueGp null)" })
    }

    if (
      !isUnsellableRarity(item.rarity) &&
      item.valueGp !== null &&
      (item.valueGp < RARITY_BANDS[item.rarity].minGp ||
        item.valueGp > RARITY_BANDS[item.rarity].maxGp)
    ) {
      issues.push({
        itemId: item.id,
        message: `valueGp ${item.valueGp} outside ${item.rarity} band`,
      })
    }
  }

  return issues
}

export function lootTableByRarity(
  regionId?: string,
): Partial<Record<ItemRarity, string[]>> {
  const items = regionId
    ? ITEM_CATALOG.filter((i) => i.regionId === regionId)
    : [...ITEM_CATALOG]
  const out: Partial<Record<ItemRarity, string[]>> = {}
  for (const item of items) {
    const list = out[item.rarity] ?? []
    list.push(item.id)
    out[item.rarity] = list
  }
  return out
}