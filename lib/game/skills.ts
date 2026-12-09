/** D&D 5e Skills & Proficiencies System */

export type SkillName =
  | "acrobatics"
  | "animalHandling"
  | "arcana"
  | "athletics"
  | "deception"
  | "history"
  | "insight"
  | "intimidation"
  | "investigation"
  | "medicine"
  | "nature"
  | "perception"
  | "performance"
  | "persuasion"
  | "religion"
  | "sleightOfHand"
  | "stealth"
  | "survival"

export interface SkillBonus {
  name: SkillName
  ability: AbilityName
  bonus: number // includes proficiency if applicable
  isProficient: boolean
}

export type AbilityName = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma"

export interface Proficiencies {
  skills: SkillName[]
  savingThrows: AbilityName[]
  weapons: string[]
  armor: string[]
  tools: string[]
  languages: string[]
}

export interface ClassProficiencies {
  savingThrows: AbilityName[]
  skillChoices: { pool: SkillName[]; count: number }
  armorProficiencies: string[]
  weaponProficiencies: string[]
  toolProficiencies: string[]
  startingHitDie: number
}

// All 18 D&D 5e skills mapped to abilities
const SKILL_TO_ABILITY: Record<SkillName, AbilityName> = {
  acrobatics: "dexterity",
  animalHandling: "wisdom",
  arcana: "intelligence",
  athletics: "strength",
  deception: "charisma",
  history: "intelligence",
  insight: "wisdom",
  intimidation: "charisma",
  investigation: "intelligence",
  medicine: "wisdom",
  nature: "intelligence",
  perception: "wisdom",
  performance: "charisma",
  persuasion: "charisma",
  religion: "intelligence",
  sleightOfHand: "dexterity",
  stealth: "dexterity",
  survival: "wisdom",
}

export function getAbilityForSkill(skill: SkillName): AbilityName {
  return SKILL_TO_ABILITY[skill]
}

// Class proficiencies (simplified)
export const CLASS_PROFICIENCIES: Record<string, ClassProficiencies> = {
  Barbarian: {
    savingThrows: ["strength", "constitution"],
    skillChoices: { pool: ["animalHandling", "athletics", "intimidation", "nature", "perception", "survival"], count: 2 },
    armorProficiencies: ["simple", "martial"],
    weaponProficiencies: [],
    toolProficiencies: [],
    startingHitDie: 12,
  },
  Bard: {
    savingThrows: ["dexterity", "charisma"],
    skillChoices: { pool: ["acrobatics", "animalHandling", "arcana", "athletics", "deception", "history", "insight", "intimidation", "investigation", "medicine", "nature", "perception", "performance", "persuasion", "religion", "sleightOfHand", "stealth", "survival"], count: 4 },
    armorProficiencies: ["light"],
    weaponProficiencies: ["simple", "hand_crossbows", "longswords", "rapiers", "shortswords"],
    toolProficiencies: ["musical_instrument"],
    startingHitDie: 8,
  },
  Cleric: {
    savingThrows: ["wisdom", "charisma"],
    skillChoices: { pool: ["insight", "medicine", "persuasion", "religion"], count: 2 },
    armorProficiencies: ["simple", "light", "medium", "heavy", "shields"],
    weaponProficiencies: ["simple"],
    toolProficiencies: [],
    startingHitDie: 8,
  },
  Druid: {
    savingThrows: ["intelligence", "wisdom"],
    skillChoices: { pool: ["animalHandling", "arcana", "insight", "medicine", "nature", "perception", "religion", "survival"], count: 2 },
    armorProficiencies: ["light", "medium", "shields"],
    weaponProficiencies: ["simple"],
    toolProficiencies: ["herbalism_kit"],
    startingHitDie: 8,
  },
  Fighter: {
    savingThrows: ["strength", "constitution"],
    skillChoices: { pool: ["acrobatics", "animalHandling", "athletics", "history", "insight", "intimidation", "perception"], count: 2 },
    armorProficiencies: ["simple", "martial", "light", "medium", "heavy", "shields"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: [],
    startingHitDie: 10,
  },
  Monk: {
    savingThrows: ["strength", "dexterity"],
    skillChoices: { pool: ["acrobatics", "athletics", "history", "insight", "religion", "stealth"], count: 2 },
    armorProficiencies: [],
    weaponProficiencies: ["simple", "shortswords"],
    toolProficiencies: ["artisan_tools_or_musical_instrument"],
    startingHitDie: 8,
  },
  Paladin: {
    savingThrows: ["wisdom", "charisma"],
    skillChoices: { pool: ["athletics", "insight", "intimidation", "medicine", "persuasion", "religion"], count: 2 },
    armorProficiencies: ["simple", "martial", "light", "medium", "heavy", "shields"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: [],
    startingHitDie: 10,
  },
  Ranger: {
    savingThrows: ["strength", "dexterity"],
    skillChoices: { pool: ["animalHandling", "athletics", "insight", "investigation", "nature", "perception", "stealth", "survival"], count: 3 },
    armorProficiencies: ["simple", "martial", "light", "medium", "shields"],
    weaponProficiencies: ["simple", "martial"],
    toolProficiencies: [],
    startingHitDie: 10,
  },
  Rogue: {
    savingThrows: ["dexterity", "intelligence"],
    skillChoices: { pool: ["acrobatics", "athletics", "deception", "history", "insight", "intimidation", "investigation", "perception", "performance", "persuasion", "religion", "sleightOfHand", "stealth"], count: 4 },
    armorProficiencies: ["light"],
    weaponProficiencies: ["simple", "hand_crossbows", "longswords", "rapiers", "shortswords"],
    toolProficiencies: ["thieves_tools"],
    startingHitDie: 8,
  },
  Sorcerer: {
    savingThrows: ["intelligence", "charisma"],
    skillChoices: { pool: ["arcana", "deception", "insight", "intimidation", "persuasion", "religion"], count: 2 },
    armorProficiencies: [],
    weaponProficiencies: ["simple", "hand_crossbows", "longswords", "rapiers", "shortswords"],
    toolProficiencies: [],
    startingHitDie: 6,
  },
  Warlock: {
    savingThrows: ["wisdom", "charisma"],
    skillChoices: { pool: ["arcana", "deception", "history", "insight", "intimidation", "investigation", "nature", "religion"], count: 2 },
    armorProficiencies: ["light"],
    weaponProficiencies: ["simple"],
    toolProficiencies: [],
    startingHitDie: 8,
  },
  Wizard: {
    savingThrows: ["intelligence", "wisdom"],
    skillChoices: { pool: ["arcana", "history", "insight", "investigation", "medicine", "religion"], count: 2 },
    armorProficiencies: [],
    weaponProficiencies: ["simple", "hand_crossbows", "longswords", "rapiers", "shortswords"],
    toolProficiencies: [],
    startingHitDie: 6,
  },
}

export function calculateSkillBonus(
  characterClass: string,
  proficiencies: Proficiencies,
  abilityModifier: number,
  proficiencyBonus: number,
  skill: SkillName
): SkillBonus {
  const isProficient = proficiencies.skills.includes(skill)
  const bonus = abilityModifier + (isProficient ? proficiencyBonus : 0)

  return {
    name: skill,
    ability: SKILL_TO_ABILITY[skill],
    bonus,
    isProficient,
  }
}

/** Optional flat bonuses by skill id (e.g. persuasion: 2 from story background). */
export function getAllSkillBonuses(
  characterClass: string,
  proficiencies: Proficiencies,
  abilityModifiers: Record<AbilityName, number>,
  proficiencyBonus: number,
  flatSkillBonuses: Partial<Record<SkillName, number>> = {},
): SkillBonus[] {
  const skills: SkillName[] = [
    "acrobatics",
    "animalHandling",
    "arcana",
    "athletics",
    "deception",
    "history",
    "insight",
    "intimidation",
    "investigation",
    "medicine",
    "nature",
    "perception",
    "performance",
    "persuasion",
    "religion",
    "sleightOfHand",
    "stealth",
    "survival",
  ]

  return skills.map((skill) => {
    const ability = SKILL_TO_ABILITY[skill]
    const abilityMod = abilityModifiers[ability] || 0
    const base = calculateSkillBonus(characterClass, proficiencies, abilityMod, proficiencyBonus, skill)
    const extra = flatSkillBonuses[skill] ?? 0
    if (!extra) return base
    return { ...base, bonus: base.bonus + extra }
  })
}

const DM_SKILL_TO_SKILL_NAME: Record<string, SkillName> = {
  Persuasion: "persuasion",
  Investigation: "investigation",
  Stealth: "stealth",
  Survival: "survival",
  Insight: "insight",
}

export function flatBonusesFromDmSkills(bonuses: Record<string, number>): Partial<Record<SkillName, number>> {
  const out: Partial<Record<SkillName, number>> = {}
  for (const [skill, value] of Object.entries(bonuses)) {
    const key = DM_SKILL_TO_SKILL_NAME[skill]
    if (key) out[key] = value
  }
  return out
}

// Spell slots by class and level
export interface SpellSlots {
  slots_1: number
  slots_2: number
  slots_3: number
  slots_4: number
  slots_5: number
  slots_6: number
  slots_7: number
  slots_8: number
  slots_9: number
  cantrips: number
}

export function getSpellSlots(characterClass: string, level: number): SpellSlots {
  // Simplified spell slot progressions
  const spellSlots: Record<string, Record<number, SpellSlots>> = {
    Wizard: {
      1: { slots_1: 2, slots_2: 0, slots_3: 0, slots_4: 0, slots_5: 0, slots_6: 0, slots_7: 0, slots_8: 0, slots_9: 0, cantrips: 3 },
      5: { slots_1: 4, slots_2: 3, slots_3: 2, slots_4: 0, slots_5: 0, slots_6: 0, slots_7: 0, slots_8: 0, slots_9: 0, cantrips: 4 },
      9: { slots_1: 4, slots_2: 4, slots_3: 4, slots_4: 3, slots_5: 2, slots_6: 0, slots_7: 0, slots_8: 0, slots_9: 0, cantrips: 5 },
    },
    Cleric: {
      1: { slots_1: 2, slots_2: 0, slots_3: 0, slots_4: 0, slots_5: 0, slots_6: 0, slots_7: 0, slots_8: 0, slots_9: 0, cantrips: 3 },
      5: { slots_1: 4, slots_2: 3, slots_3: 2, slots_4: 0, slots_5: 0, slots_6: 0, slots_7: 0, slots_8: 0, slots_9: 0, cantrips: 3 },
    },
  }

  const classSlots = spellSlots[characterClass]
  if (!classSlots) {
    return { slots_1: 0, slots_2: 0, slots_3: 0, slots_4: 0, slots_5: 0, slots_6: 0, slots_7: 0, slots_8: 0, slots_9: 0, cantrips: 0 }
  }

  // Get closest level tier
  const levelTiers = Object.keys(classSlots)
    .map(Number)
    .sort((a, b) => a - b)
  const tier = levelTiers.reverse().find((t) => t <= level) || 1

  return classSlots[tier]
}
