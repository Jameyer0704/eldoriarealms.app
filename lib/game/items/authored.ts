import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { RARITY_BANDS } from "./rarity"
import type { CatalogItem, DiceBonus, DiceBonusScope, ItemRarity } from "./types"

type ItemRow = Record<string, unknown> & {
  id: string
  rating: string
  name: string
  kind: string
  rarity: string
  description: string
}

export type RewardItem = CatalogItem & { description?: string; lore?: string }

const scopes: readonly DiceBonusScope[] = [
  "all_checks",
  "attack",
  "spell",
  "ac",
  "persuasion",
  "stealth",
  "investigation",
  "perception",
  "insight",
  "intimidation",
  "athletics",
  "survival",
  "deception",
]

function bonuses(value: unknown): DiceBonus[] {
  if (!Array.isArray(value)) return []
  const result: DiceBonus[] = []
  for (const row of value) {
    const scope = scopes.find((s) => s === row?.scope)
    if (scope && Number.isInteger(row.bonus)) {
      result.push({
        scope,
        bonus: row.bonus,
        ...(typeof row.condition === "string" ? { condition: row.condition } : {}),
      })
    }
  }
  return result
}

function project(row: ItemRow, id: string): CatalogItem {
  const kind = row.story_kind ?? row.kind
  const rarity = (row.catalog_rarity ??
    (row.kind === "boss" ? "boss_drop" : row.rarity)) as ItemRarity
  if (!Object.hasOwn(RARITY_BANDS, rarity)) throw new Error("Unknown item rarity for " + id)
  const band = RARITY_BANDS[rarity]
  const value = row.value_gp
  const valueGp =
    !band.unsellable && typeof value === "number" && value >= band.minGp && value <= band.maxGp
      ? value
      : null
  const giftable = row.giftable === true
  const slot = row.slot
  return {
    id,
    name: row.name,
    rarity,
    valueGp,
    giftable,
    kind:
      kind === "gift" || kind === "gear" || kind === "consumable" || kind === "keepsake"
        ? kind
        : "relic",
    regionId: String(row.region_id ?? ""),
    weightLb: typeof row.weight_lb === "number" ? row.weight_lb : 0,
    slot:
      slot === "armor" ||
      slot === "accessory" ||
      slot === "cloak" ||
      slot === "weapon" ||
      slot === "focus"
        ? slot
        : undefined,
    contentTags: [
      ...(giftable ? ["gift_item" as const] : []),
      ...(valueGp === null ? ["unsellable" as const] : []),
      ...(rarity === "legendary" || rarity === "boss_drop" ? [rarity] : []),
    ],
    passiveEffect: typeof row.passive_effect === "string" ? row.passive_effect : undefined,
    diceBonuses: bonuses(row.dice_bonuses),
    giftNpcIds: Array.isArray(row.gift_npc_ids) ? row.gift_npc_ids.map(authoredNpcId) : [],
    keepsakeFrom:
      typeof row.keepsake_from === "string" ? authoredNpcId(row.keepsake_from) : undefined,
    questIds: Array.isArray(row.quest_ids)
      ? row.quest_ids.map((key: string) => key.replace(/-/g, "_"))
      : [],
  }
}

/** Build an isolated index. A pack can supply lore for a handcrafted item without replacing its rules. */
export function indexAuthoredItems(
  rows: readonly ItemRow[],
  existing: readonly CatalogItem[] = [],
) {
  const items = new Map<string, RewardItem>(existing.map((item) => [item.id, item]))
  const aliases = new Map<string, string>()
  for (const row of rows) {
    if (row.rating !== "pg13") continue
    const normalized = row.id.replace(/-/g, "_")
    const id = typeof row.repo_id === "string" ? row.repo_id : normalized
    if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Error("Invalid item ID " + id)
    for (const key of new Set([row.id, normalized, id])) {
      if (aliases.has(key) || (key !== id && items.has(key)))
        throw new Error("Duplicate item ID " + key)
      aliases.set(key, id)
    }
    items.set(id, {
      ...(items.get(id) ?? project(row, id)),
      description: row.description,
      lore: typeof row.lore === "string" ? row.lore : undefined,
    })
  }
  const byId = new Map(items)
  for (const [alias, id] of aliases) byId.set(alias, items.get(id)!)
  return { items: [...items.values()], byId }
}
