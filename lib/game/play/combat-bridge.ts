import { ITEM_BY_NAME } from "@/lib/content/items"
import { CANONICAL_ARMOR } from "@/lib/game/content/items"
import { bagEffect } from "@/lib/game/bag-effect"
import { getSpellById } from "@/lib/game/magic/spells"
import { defaultMonsterStats, lookupMonster } from "@/lib/game/monsters"
import { abilityModifier } from "@/lib/game/progression"
import { encounterFlag } from "@/lib/game/explore/combat-rewards"
import { questFlagsFromMemory } from "@/lib/game/explore/conditions"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type {
  CombatEnemyTemplate,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatSpellOption,
} from "@/lib/game/combat/types"
import type { InventoryItem, Player } from "@/lib/types"

const ARMOR_CATEGORIES = new Set(["light", "medium", "heavy", "shield"])

export function combatPlayerFromRow(player: Player): CombatPlayerSnapshot {
  return {
    id: player.id,
    name: player.character_name || player.player_name || "Hero",
    characterClass: player.character_class || "fighter",
    level: player.level || 1,
    hp: player.hit_points,
    maxHp: player.max_hit_points,
    storedAc: player.armor_class,
    strength: player.strength,
    dexterity: player.dexterity,
    constitution: player.constitution,
    intelligence: player.intelligence,
    wisdom: player.wisdom,
    charisma: player.charisma,
    spellSlots: { ...(player.spell_slots ?? {}) },
    spellSlotsMax: { ...(player.spell_slots_max ?? {}) },
    gold: player.gold ?? 0,
    xp: player.experience_points ?? 0,
  }
}

export function combatGearFromInventory(items: InventoryItem[]): CombatGearItem[] {
  return items.map((item) => {
    const catalog = ITEM_BY_NAME[item.item_name.trim().toLowerCase()]
    const armor = catalog ? CANONICAL_ARMOR[catalog.id as keyof typeof CANONICAL_ARMOR] : undefined
    const props = item.properties ?? {}
    const categoryRaw = typeof props.armorCategory === "string" ? props.armorCategory : armor?.armorCategory
    const armorCategory =
      categoryRaw && ARMOR_CATEGORIES.has(categoryRaw)
        ? (categoryRaw as CombatGearItem["armorCategory"])
        : undefined
    const heal = bagEffect(item)
    return {
      id: item.id,
      name: item.item_name,
      itemType: item.item_type,
      equipped: Boolean(item.is_equipped),
      quantity: item.quantity ?? 1,
      armorBonus: item.armor_bonus || armor?.armorBonus,
      armorCategory,
      maxDexBonus: typeof props.maxDexBonus === "number" ? props.maxDexBonus : armor?.maxDexBonus,
      healExpr: heal?.formula ?? undefined,
    }
  })
}

export function combatSpellsFromPlayer(player: Player): CombatSpellOption[] {
  const raw = player.spells
  const tokens: string[] = []
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry === "string") tokens.push(entry)
      else if (entry && typeof entry === "object" && "id" in entry && typeof entry.id === "string") {
        tokens.push(entry.id)
      } else if (entry && typeof entry === "object" && "name" in entry && typeof entry.name === "string") {
        tokens.push(entry.name)
      }
    }
  }
  const spells: CombatSpellOption[] = []
  const seen = new Set<string>()
  for (const token of tokens) {
    const spell = getSpellById(token) ?? getSpellById(token.trim().toLowerCase().replaceAll(" ", "_"))
    if (!spell || seen.has(spell.id)) continue
    seen.add(spell.id)
    const damage = spell.mechanical.match(/(\d+d\d+(?:\+\d+)?)/)?.[1]
    spells.push({
      id: spell.id,
      name: spell.name,
      level: spell.cost.slotLevel ?? 0,
      damage,
      attack: spell.tags.includes("attack") || Boolean(damage),
    })
  }
  return spells
}

export function enemyTemplateFromScene(
  scene: ExploreScene | undefined,
  memory: unknown,
  level: number,
): CombatEnemyTemplate | null {
  if (!scene?.combat?.enabled) return null
  const flag = encounterFlag(scene)
  if (flag && questFlagsFromMemory(memory)[flag]) return null
  const spawn = scene.combat.enemySpawns?.[0]
  const enemyId = spawn?.enemyId ?? scene.combat.bossId ?? "dock-thug"
  const label = enemyId.replaceAll("-", " ")
  const stats = lookupMonster(label) ?? defaultMonsterStats(label, level)
  return {
    id: enemyId,
    name: label.replace(/\b\w/g, (ch) => ch.toUpperCase()),
    enemyId,
    ac: stats.ac,
    maxHp: stats.avgHp,
    dexMod: 1,
    attackBonus: Math.max(2, abilityModifier(12) + 1),
    damageExpr: stats.hitDice.includes("d") ? "1d6+1" : "1d6+1",
  }
}

export type InventoryCombatWrite =
  | { op: "update"; id: string; quantity: number }
  | { op: "delete"; id: string }
  | { op: "insert"; name: string; itemType: string; quantity: number; catalogItemId?: string }

/** Diff the bag the combat resolver returned against the rows currently saved. */
export function inventoryWritesFromCombat(
  before: InventoryItem[],
  after: CombatGearItem[],
): InventoryCombatWrite[] {
  const writes: InventoryCombatWrite[] = []
  const remaining = new Map(after.map((item) => [item.id, item]))
  for (const row of before) {
    const next = remaining.get(row.id)
    if (!next || (next.quantity ?? 1) <= 0) {
      writes.push({ op: "delete", id: row.id })
      remaining.delete(row.id)
      continue
    }
    if ((next.quantity ?? 1) !== (row.quantity ?? 1)) {
      writes.push({ op: "update", id: row.id, quantity: next.quantity ?? 1 })
    }
    remaining.delete(row.id)
  }
  for (const leftover of remaining.values()) {
    const existing = before.find(
      (row) => row.item_name.trim().toLowerCase() === leftover.name.trim().toLowerCase(),
    )
    if (existing) {
      writes.push({
        op: "update",
        id: existing.id,
        quantity: (existing.quantity ?? 1) + (leftover.quantity ?? 1),
      })
      continue
    }
    writes.push({
      op: "insert",
      name: leftover.name,
      itemType: leftover.itemType,
      quantity: leftover.quantity ?? 1,
      catalogItemId: leftover.id.startsWith("i_") || leftover.id.startsWith("i-") ? leftover.id : undefined,
    })
  }
  return writes
}
