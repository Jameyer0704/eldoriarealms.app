import { catalogItemById } from "@/lib/game/items/catalog"
import type { CatalogItem, InventoryStackRow } from "@/lib/game/items/types"

export const DEFAULT_STACK_LIMIT = 99

export function stackLimitFor(item: CatalogItem): number {
  return item.stackLimit ?? (item.kind === "consumable" ? 10 : 1)
}

export function canStackItems(a: CatalogItem, b: CatalogItem): boolean {
  return a.id === b.id && a.kind === "consumable"
}

export function addToStacks(
  stacks: InventoryStackRow[],
  itemId: string,
  quantity: number,
  lookup: (id: string) => CatalogItem | undefined = catalogItemById,
): InventoryStackRow[] {
  const item = lookup(itemId)
  if (!item || quantity <= 0) return stacks
  const limit = stackLimitFor(item)
  const out = stacks.map((s) => ({ ...s }))
  let remaining = quantity
  const existing = out.find((s) => s.itemId === item.id)
  if (existing && item.kind === "consumable") {
    const space = limit - existing.quantity
    const add = Math.min(space, remaining)
    existing.quantity += add
    remaining -= add
  }
  if (remaining > 0 && !existing) {
    out.push({ itemId: item.id, quantity: Math.min(limit, remaining) })
    remaining -= Math.min(limit, remaining)
  }
  return out.filter((s) => s.quantity > 0)
}

export function totalCarriedWeight(stacks: readonly InventoryStackRow[]): number {
  let w = 0
  for (const row of stacks) {
    const item = catalogItemById(row.itemId)
    if (!item) continue
    w += item.weightLb * row.quantity
  }
  return Math.round(w * 10) / 10
}

export function consumableBuffBonus(
  itemId: string,
): { attack?: number; checkScope?: string; turns?: number } | null {
  const item = catalogItemById(itemId)
  if (!item?.consumable) return null
  const c = item.consumable
  if (c.kind === "buff_attack") {
    return { attack: c.flatBonus ?? 0, turns: c.durationTurns }
  }
  if (c.kind === "buff_check" && c.checkScope) {
    return { checkScope: c.checkScope, turns: c.durationTurns }
  }
  return null
}
