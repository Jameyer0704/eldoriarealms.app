import { catalogItemById } from "@/lib/game/items/catalog"
import { combineAndCapDiceBonuses } from "@/lib/game/items/dice-cap"
import type {
  CheckBonusContext,
  CheckKind,
  DiceBonus,
  DiceBonusScope,
  EquippedLoadout,
} from "@/lib/game/items/types"

const SLOT_ORDER: (keyof EquippedLoadout)[] = [
  "weapon",
  "armor",
  "accessory",
  "cloak",
  "focus",
]

function matchesCondition(condition: string | undefined, ctx: CheckBonusContext): boolean {
  if (!condition) return true
  const c = condition.toLowerCase()
  if (c.includes("at night") || c.includes("dusk")) {
    return ctx.timeOfDay === "night" || ctx.timeOfDay === "dusk"
  }
  if (c.includes("at dawn")) {
    return ctx.timeOfDay === "dawn"
  }
  if (c.includes("bonded partner") || c.includes("beloved")) {
    return ctx.bondedPartnerPresent === true
  }
  if (c.includes("rivervale") && ctx.regionId) {
    return ctx.regionId === "rivervale"
  }
  if (c.includes("in cities")) {
    return true
  }
  if (c.includes("at court")) {
    return ctx.regionId === "llerivalen"
  }
  if (c.includes("reveal an erased name")) {
    return true
  }
  return true
}

function scopeApplies(
  bonus: DiceBonus,
  kind: CheckKind,
  ctx: CheckBonusContext,
): boolean {
  if (!matchesCondition(bonus.condition, ctx)) return false
  if (bonus.scope === "all_checks") return true
  if (kind === "attack" && bonus.scope === "attack") return true
  if (kind === "spell" && bonus.scope === "spell") return true
  if (kind === "ac" && bonus.scope === "ac") return true
  if (kind === "skill" && ctx.skill === bonus.scope) return true
  if (kind === "generic" && ctx.skill === bonus.scope) return true
  return false
}

export function equippedItemIds(loadout: EquippedLoadout): string[] {
  return SLOT_ORDER.map((slot) => loadout[slot]).filter((id): id is string => Boolean(id))
}

export function sumEquipmentBonuses(
  loadout: EquippedLoadout,
  kind: CheckKind,
  ctx: CheckBonusContext = {},
): number {
  let sum = 0
  for (const slot of SLOT_ORDER) {
    const id = loadout[slot]
    if (!id) continue
    const item = catalogItemById(id)
    if (!item?.diceBonuses) continue
    for (const bonus of item.diceBonuses) {
      if (scopeApplies(bonus, kind, ctx)) sum += bonus.bonus
    }
  }
  return sum
}

export interface ResolvedCheckBonuses {
  gearRaw: number
  gearCapped: number
  consumableBuff: number
  magicItemBuff: number
  totalItemBonus: number
}

export function resolveCheckDiceBonuses(input: {
  loadout: EquippedLoadout
  kind: CheckKind
  ctx?: CheckBonusContext
  consumableBuff?: number
  magicItemBuff?: number
}): ResolvedCheckBonuses {
  const gearRaw = sumEquipmentBonuses(input.loadout, input.kind, input.ctx ?? {})
  const totalItemBonus = combineAndCapDiceBonuses({
    gear: gearRaw,
    consumableBuff: input.consumableBuff ?? 0,
    magicItemBuff: input.magicItemBuff ?? 0,
  })
  return {
    gearRaw,
    gearCapped: Math.min(gearRaw, totalItemBonus),
    consumableBuff: input.consumableBuff ?? 0,
    magicItemBuff: input.magicItemBuff ?? 0,
    totalItemBonus,
  }
}

export function canEquipInSlot(itemId: string, slot: keyof EquippedLoadout): boolean {
  const item = catalogItemById(itemId)
  if (!item?.slot) return false
  return item.slot === slot
}

export function applyLoadoutItem(
  loadout: EquippedLoadout,
  itemId: string,
): EquippedLoadout | null {
  const item = catalogItemById(itemId)
  if (!item?.slot) return null
  return { ...loadout, [item.slot]: itemId }
}

export function skillScopeFromLabel(label: string): DiceBonusScope | undefined {
  const key = label.trim().toLowerCase().replace(/\s+/g, "_")
  const map: Record<string, DiceBonusScope> = {
    stealth: "stealth",
    persuasion: "persuasion",
    perception: "perception",
    investigation: "investigation",
    insight: "insight",
    intimidation: "intimidation",
    athletics: "athletics",
    survival: "survival",
    deception: "deception",
  }
  return map[key]
}