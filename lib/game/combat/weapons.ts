import { weaponAttack, weaponKey } from "@/lib/game/combat"
import { abilityModifier, proficiencyBonus } from "@/lib/game/progression"
import type { CombatGearItem, CombatPlayerSnapshot } from "@/lib/game/combat/types"

export function equippedWeapon(inventory: CombatGearItem[]): CombatGearItem | undefined {
  return inventory.find((item) => item.equipped && item.itemType === "weapon" && (item.quantity ?? 1) > 0)
}

export function playerAttackProfile(player: CombatPlayerSnapshot, inventory: CombatGearItem[]) {
  const weapon = equippedWeapon(inventory)
  const strMod = abilityModifier(player.strength)
  const dexMod = abilityModifier(player.dexterity)
  const profile = weaponAttack(weapon ? weaponKey(weapon.name) : "unarmed", strMod, dexMod) ?? {
    modifier: strMod,
    damage: `1d4${strMod >= 0 ? "+" : ""}${strMod || ""}`,
  }
  const proficiency = proficiencyBonus(player.level)
  return {
    abilityMod: profile.modifier,
    proficiency,
    attackBonus: profile.modifier + proficiency,
    damageExpr: profile.damage,
    weaponName: weapon?.name ?? "Unarmed",
  }
}

export function spellcastingModifier(player: CombatPlayerSnapshot): number {
  const cls = player.characterClass.trim().toLowerCase()
  if (cls === "wizard") return abilityModifier(player.intelligence)
  if (cls === "cleric" || cls === "druid" || cls === "ranger") return abilityModifier(player.wisdom)
  return abilityModifier(player.charisma)
}
