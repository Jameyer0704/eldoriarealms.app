import { abilityModifier, startingArmorClass } from "@/lib/game/progression"
import type { CombatGearItem, CombatPlayerSnapshot } from "@/lib/game/combat/types"

function equippedArmor(inventory: CombatGearItem[]) {
  return inventory.find(
    (item) =>
      item.equipped &&
      item.armorCategory &&
      item.armorCategory !== "shield" &&
      (item.quantity ?? 1) > 0,
  )
}

function hasEquippedShield(inventory: CombatGearItem[]) {
  return inventory.some(
    (item) => item.equipped && item.armorCategory === "shield" && (item.quantity ?? 1) > 0,
  )
}

/** Live AC from currently equipped gear. Never trust a stale stored armor_class. */
export function armorClassFromGear(player: CombatPlayerSnapshot, inventory: CombatGearItem[]): number {
  const armor = equippedArmor(inventory)
  return startingArmorClass({
    dexMod: abilityModifier(player.dexterity),
    conMod: abilityModifier(player.constitution),
    wisMod: abilityModifier(player.wisdom),
    charClass: player.characterClass,
    equippedArmor: armor
      ? {
          armorBonus: armor.armorBonus ?? 10,
          maxDexBonus: armor.maxDexBonus,
          category: armor.armorCategory ?? "light",
        }
      : undefined,
    hasShield: hasEquippedShield(inventory),
  })
}

export function syncPlayerArmorClass(
  player: CombatPlayerSnapshot,
  inventory: CombatGearItem[],
): CombatPlayerSnapshot {
  return { ...player, storedAc: armorClassFromGear(player, inventory) }
}
