import type { SlotMap } from "@/lib/game/combat/types"

export function canCastSpell(slots: SlotMap, level: number): boolean {
  if (level <= 0) return true
  return (slots[String(level)] ?? 0) > 0
}

export function spendSpellSlot(
  slots: SlotMap,
  level: number,
): { ok: true; slots: SlotMap } | { ok: false; reason: string } {
  if (level <= 0) return { ok: true, slots: { ...slots } }
  const key = String(level)
  const current = slots[key] ?? 0
  if (current <= 0) {
    return { ok: false, reason: "No spell slot remaining for that spell." }
  }
  return { ok: true, slots: { ...slots, [key]: current - 1 } }
}

export function resetSpellSlots(max: SlotMap): SlotMap {
  return { ...max }
}

export function restoreSpellSlotsOnShortRest(
  characterClass: string,
  slots: SlotMap,
  max: SlotMap,
): SlotMap {
  if (characterClass.trim().toLowerCase() === "warlock") return { ...max }
  return { ...slots }
}
