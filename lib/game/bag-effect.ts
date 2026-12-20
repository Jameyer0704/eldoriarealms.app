import { catalogItemById } from "@/lib/game/items/catalog"
import { CANONICAL_POTIONS } from "@/lib/game/content/items"

// Library grants use "supply", while older bags and dice outcomes use "potion".
export function bagEffect(item: {
  item_name: string
  item_type: string | null
  properties?: Record<string, unknown> | null
}) {
  const type = item.item_type?.toLowerCase()
  if (type !== "potion" && type !== "consumable" && type !== "supply") return null
  const catalogId = item.properties?.catalogItemId
  if (typeof catalogId === "string") {
    const effect = catalogItemById(catalogId)?.consumable
    if (effect?.kind !== "heal" || !effect.expression) return null
    return { formula: effect.expression, detail: `Restore ${effect.expression} hit points.` }
  }
  const name = item.item_name.trim().toLowerCase()
  const potion = Object.values(CANONICAL_POTIONS).find((entry) => entry.name.toLowerCase() === name)
  if (potion) {
    return { formula: potion.healingDie ?? null, detail: potion.effect }
  }
  // Preserve the original range for legacy food and unlisted consumables.
  if (type === "supply") return null
  return { formula: "2d4+1", detail: "Restore 2d4+1 hit points." }
}
