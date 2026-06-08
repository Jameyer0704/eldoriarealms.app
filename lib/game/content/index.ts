/**
 * Canonical content data layer for Eldoria.
 * Central re-export and helpers for the entire game-content registry.
 */

// ---------------------------------------------------------------------------
// Re-exports
// ---------------------------------------------------------------------------

export * from "./types"
export * from "./items"
export * from "./spells"
export * from "./classes"
export * from "./races"
export * from "./backgrounds"

// ---------------------------------------------------------------------------
// Local imports for helpers
// ---------------------------------------------------------------------------

import {
  CANONICAL_WEAPONS,
  CANONICAL_ARMOR,
  CANONICAL_POTIONS,
  CANONICAL_MISC,
  lookupCanonicalItem,
} from "./items"

import { CANONICAL_CLASSES } from "./classes"

import type {
  CanonicalWeapon,
  CanonicalArmor,
  CanonicalPotion,
  CanonicalMiscItem,
  CanonicalItem,
} from "./types"

// ---------------------------------------------------------------------------
// Starting-loadout inventory row shape (matches InventoryItem DB schema)
// ---------------------------------------------------------------------------

export interface StartingInventoryRow {
  item_name: string
  item_type: string
  description: string
  /** Weapon damage string (e.g. "1d8") or null for non-weapons */
  damage: string | null
  /** Armor bonus (base AC or flat bonus); 0 for non-armor */
  armor_bonus: number
  is_equipped: boolean
  quantity: number
}

// ---------------------------------------------------------------------------
// getStartingLoadout
// ---------------------------------------------------------------------------

/**
 * Resolve a class's canonical starting gold and equipment into ready-to-insert
 * inventory rows.
 *
 * Equip logic:
 * - The first weapon found in the list is marked `is_equipped = true`.
 * - Body armor (armorCategory !== "shield") is marked `is_equipped = true`.
 * - A shield is marked `is_equipped = true`.
 * - All other items (misc, potions, extra weapons) are `is_equipped = false`.
 *
 * @param classId - Lowercase class id (e.g. "fighter", "wizard")
 * @returns `{ gold, items }` — gold to credit the player; array of inventory rows.
 */
export function getStartingLoadout(classId: string): {
  gold: number
  items: StartingInventoryRow[]
} {
  const classDef = CANONICAL_CLASSES[classId.toLowerCase()]
  if (!classDef) {
    return { gold: 0, items: [] }
  }

  let firstWeaponEquipped = false
  let bodyArmorEquipped = false
  let shieldEquipped = false

  const items: StartingInventoryRow[] = classDef.startingEquipmentIds.map((rawId) => {
    // Allow simple duplicate notation like "handaxe" × 2 in the list
    const id = rawId.toLowerCase()
    const entry: CanonicalItem | undefined = lookupCanonicalItem(id)

    if (!entry) {
      // Fallback: return a minimal unknown item row
      return {
        item_name: id,
        item_type: "misc",
        description: "A piece of starting equipment.",
        damage: null,
        armor_bonus: 0,
        is_equipped: false,
        quantity: 1,
      }
    }

    // Build the row based on item type
    if (entry.item_type === "weapon") {
      const w = entry as CanonicalWeapon
      const equip = !firstWeaponEquipped
      if (equip) firstWeaponEquipped = true
      return {
        item_name: w.name,
        item_type: "weapon",
        description: w.description,
        damage: w.damage,
        armor_bonus: 0,
        is_equipped: equip,
        quantity: 1,
      }
    }

    if (entry.item_type === "armor") {
      const a = entry as CanonicalArmor
      let equip = false
      if (a.armorCategory === "shield" && !shieldEquipped) {
        equip = true
        shieldEquipped = true
      } else if (a.armorCategory !== "shield" && !bodyArmorEquipped) {
        equip = true
        bodyArmorEquipped = true
      }
      return {
        item_name: a.name,
        item_type: "armor",
        description: a.description,
        damage: null,
        armor_bonus: a.armorBonus,
        is_equipped: equip,
        quantity: 1,
      }
    }

    if (entry.item_type === "potion") {
      const p = entry as CanonicalPotion
      return {
        item_name: p.name,
        item_type: "potion",
        description: p.description,
        damage: null,
        armor_bonus: 0,
        is_equipped: false,
        quantity: 1,
      }
    }

    // misc
    const m = entry as CanonicalMiscItem
    return {
      item_name: m.name,
      item_type: "misc",
      description: m.description,
      damage: null,
      armor_bonus: 0,
      is_equipped: false,
      quantity: 1,
    }
  })

  return {
    gold: classDef.startingGold,
    items,
  }
}

// ---------------------------------------------------------------------------
// ITEM_CATALOG_SUMMARY
// ---------------------------------------------------------------------------

/**
 * Compact text catalog of all canonical items suitable for injection
 * into a DM system prompt. Grouped by category with key stats inline.
 */
export const ITEM_CATALOG_SUMMARY: string = (() => {
  const lines: string[] = ["=== ELDORIA ITEM CATALOG ===", ""]

  // Weapons
  lines.push("-- WEAPONS --")
  for (const w of Object.values(CANONICAL_WEAPONS)) {
    const props = w.properties.join(", ")
    const rangeStr = w.range ? ` range ${w.range[0]}/${w.range[1]}ft` : ""
    lines.push(
      `${w.name}: ${w.damage} ${w.damageType}${rangeStr} | ${props} | ${w.valueGP}gp`
    )
  }
  lines.push("")

  // Armor
  lines.push("-- ARMOR --")
  for (const a of Object.values(CANONICAL_ARMOR)) {
    const acStr =
      a.armorCategory === "shield"
        ? `+${a.armorBonus} AC (shield)`
        : `AC ${a.armorBonus} (${a.armorCategory})`
    const dex = a.maxDexBonus !== undefined ? ` maxDex+${a.maxDexBonus}` : ""
    const str = a.strengthReq ? ` Str${a.strengthReq}` : ""
    const stealth = a.stealthDisadvantage ? " Stealth-disadv" : ""
    lines.push(`${a.name}: ${acStr}${dex}${str}${stealth} | ${a.valueGP}gp`)
  }
  lines.push("")

  // Potions
  lines.push("-- POTIONS --")
  for (const p of Object.values(CANONICAL_POTIONS)) {
    const heal = p.healingDie ? ` heals ${p.healingDie}` : ""
    lines.push(`${p.name}:${heal} ${p.effect} | ${p.valueGP}gp`)
  }
  lines.push("")

  // Misc
  lines.push("-- MISCELLANEOUS --")
  for (const m of Object.values(CANONICAL_MISC)) {
    lines.push(`${m.name}: ${m.valueGP}gp ${m.weight}lb`)
  }

  return lines.join("\n")
})()
