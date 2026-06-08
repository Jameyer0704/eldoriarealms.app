/**
 * Canonical content type definitions for the Eldoria D&D RPG.
 * All game-content modules reference these interfaces.
 */

// ---------------------------------------------------------------------------
// Shared enumerations
// ---------------------------------------------------------------------------

export type ItemRarity = "common" | "uncommon" | "rare" | "very_rare" | "legendary"

export type DamageType =
  | "slashing"
  | "piercing"
  | "bludgeoning"
  | "fire"
  | "cold"
  | "lightning"
  | "thunder"
  | "poison"
  | "acid"
  | "psychic"
  | "radiant"
  | "necrotic"
  | "force"

export type WeaponProperty =
  | "finesse"
  | "light"
  | "thrown"
  | "two_handed"
  | "versatile"
  | "reach"
  | "heavy"
  | "loading"
  | "ammunition"
  | "special"
  | "martial"
  | "simple"

export type SpellSchool =
  | "Abjuration"
  | "Conjuration"
  | "Divination"
  | "Enchantment"
  | "Evocation"
  | "Illusion"
  | "Necromancy"
  | "Transmutation"

/** 0 = cantrip */
export type SpellLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

export interface CanonicalWeapon {
  id: string
  name: string
  item_type: "weapon"
  description: string
  /** Damage dice expression, e.g. "1d8" */
  damage: string
  damageType: DamageType
  properties: WeaponProperty[]
  weight: number // lb
  valueGP: number
  rarity: ItemRarity
  /** For ranged weapons: [normal, long] in feet */
  range?: [number, number]
}

export interface CanonicalArmor {
  id: string
  name: string
  item_type: "armor"
  description: string
  /**
   * For body armor: the base AC it sets (e.g. 16 for chain mail).
   * For a shield: the flat AC bonus it grants (+2).
   */
  armorBonus: number
  armorCategory: "light" | "medium" | "heavy" | "shield"
  /** Maximum Dexterity modifier that applies (undefined = no cap) */
  maxDexBonus?: number
  /** Minimum Strength score required to wear without speed penalty */
  strengthReq?: number
  /** Whether the wearer has disadvantage on Stealth checks */
  stealthDisadvantage?: boolean
  weight: number // lb
  valueGP: number
  rarity: ItemRarity
}

export interface CanonicalPotion {
  id: string
  name: string
  item_type: "potion"
  description: string
  /** Healing dice expression, if applicable, e.g. "2d4+2" */
  healingDie?: string
  effect: string
  weight: number // lb
  valueGP: number
  rarity: ItemRarity
}

export interface CanonicalMiscItem {
  id: string
  name: string
  item_type: "misc"
  description: string
  weight: number // lb
  valueGP: number
  rarity: ItemRarity
}

export type CanonicalItem = CanonicalWeapon | CanonicalArmor | CanonicalPotion | CanonicalMiscItem

// ---------------------------------------------------------------------------
// Spells
// ---------------------------------------------------------------------------

export interface SpellComponents {
  verbal: boolean
  somatic: boolean
  /** Material component description, if required */
  material?: string
}

export interface CanonicalSpell {
  id: string
  name: string
  level: SpellLevel
  school: SpellSchool
  castTime: string
  range: string
  components: SpellComponents
  duration: string
  concentration: boolean
  description: string
  /** How the spell improves when cast at a higher level */
  upcastEffect?: string
  /** Ability used for saving throw, if any */
  savingThrow?: "Strength" | "Dexterity" | "Constitution" | "Intelligence" | "Wisdom" | "Charisma"
  /** Whether the spell requires an attack roll */
  attackRoll?: "melee" | "ranged"
  /** Damage dice, e.g. "3d6" */
  damage?: string
  /** Healing dice, e.g. "1d8" */
  healingDie?: string
  /** Which classes have access to this spell */
  classes: string[]
}

// ---------------------------------------------------------------------------
// Classes
// ---------------------------------------------------------------------------

export interface ClassFeature {
  name: string
  level: number
  description: string
}

export interface ClassDefinition {
  id: string
  name: string
  description: string
  hitDie: number
  primaryAbility: string[]
  savingThrows: string[]
  armorProficiencies: string[]
  weaponProficiencies: string[]
  skillChoiceCount: number
  skillChoicePool: string[]
  isSpellcaster: boolean
  spellcastingAbility?: string
  features: ClassFeature[]
  /** Starting gold in GP */
  startingGold: number
  /** IDs of canonical items granted at character creation */
  startingEquipmentIds: string[]
}

// ---------------------------------------------------------------------------
// Races
// ---------------------------------------------------------------------------

export interface AbilityScoreIncrease {
  ability: string
  increase: number
}

export interface RacialFeature {
  name: string
  description: string
}

export interface RaceDefinition {
  id: string
  name: string
  description: string
  abilityScoreIncreases: AbilityScoreIncrease[]
  speed: number
  size: "Small" | "Medium" | "Large"
  languages: string[]
  darkvision?: number // feet
  features: RacialFeature[]
}

// ---------------------------------------------------------------------------
// Backgrounds
// ---------------------------------------------------------------------------

export interface BackgroundFeature {
  name: string
  description: string
}

export interface BackgroundDefinition {
  id: string
  name: string
  description: string
  skillProficiencies: string[]
  toolProficiencies: string[]
  /** Number of bonus languages granted */
  languages: number
  feature: BackgroundFeature
}
