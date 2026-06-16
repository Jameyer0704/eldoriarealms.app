/** D&D 5e Combat System */

export interface CombatEncounter {
  id: string
  sessionId: string
  enemies: Enemy[]
  round: number
  currentTurnIndex: number
  isActive: boolean
}

export interface Enemy {
  id: string
  name: string
  ac: number
  maxHp: number
  currentHp: number
  initiative: number
  damageResistances?: string[]
  damageImmunities?: string[]
}

export interface CombatAction {
  type: "attack" | "spell" | "ability" | "dash" | "dodge" | "disengage" | "help" | "hide" | "ready"
  target?: string
  damage?: number
  save?: { ability: string; dc: number }
}

export interface AttackRoll {
  d20: number
  modifier: number
  total: number
  hit: boolean
  critical: boolean
  isMiss: boolean
}

export interface DamageRoll {
  dice: string
  rolls: number[]
  modifier: number
  total: number
}

export function rollInitiative(dexModifier: number): number {
  // Crypto RNG — initiative is a fairness-relevant roll in multiplayer.
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  const d20 = (buf[0] % 20) + 1
  return d20 + dexModifier
}

export function rollAttack(d20: number, modifier: number, targetAC: number): AttackRoll {
  const critical = d20 === 20
  const isMiss = d20 === 1
  const total = d20 + modifier
  const hit = isMiss ? false : critical ? true : total >= targetAC

  return { d20, modifier, total, hit, critical, isMiss }
}

export function calculateDamage(
  diceType: number,
  numDice: number,
  modifier: number,
  rolls: number[]
): DamageRoll {
  const total = rolls.reduce((a, b) => a + b, 0) + modifier
  return {
    dice: `${numDice}d${diceType}`,
    rolls,
    modifier,
    total: Math.max(1, total), // minimum 1 damage
  }
}

export function applyResistance(damage: number, resistance: boolean, immunity: boolean): number {
  if (immunity) return 0
  if (resistance) return Math.floor(damage / 2)
  return damage
}

// Weapon damage tables (die + modifier applied by caller)
export const WEAPON_DAMAGE: Record<string, { die: number; numDice: number }> = {
  // Melee
  dagger: { die: 4, numDice: 1 },
  shortsword: { die: 6, numDice: 1 },
  longsword: { die: 8, numDice: 1 },
  greatsword: { die: 6, numDice: 2 },
  handaxe: { die: 6, numDice: 1 },
  mace: { die: 6, numDice: 1 },
  morningstar: { die: 8, numDice: 1 },
  rapier: { die: 8, numDice: 1 },
  scimitar: { die: 6, numDice: 1 },
  spear: { die: 6, numDice: 1 },
  warhammer: { die: 8, numDice: 1 },

  // Ranged
  shortbow: { die: 6, numDice: 1 },
  longbow: { die: 8, numDice: 1 },
  crossbow: { die: 8, numDice: 1 },
  handcrossbow: { die: 6, numDice: 1 },

  // Unarmed
  unarmed: { die: 4, numDice: 1 }, // monk gets bonus with martial arts
}

// Saving throws by ability
export const SAVING_THROW_ABILITIES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const

// D&D 5e Skills tied to abilities
export const SKILLS: Record<string, "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma"> = {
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

// Conditions and their effects
export const CONDITIONS = {
  blinded: "Attack rolls against you have advantage. Your attack rolls have disadvantage.",
  charmed: "You can't attack the charmer or target them with harmful ability or spell.",
  deafened: "You can't hear, and you automatically fail ability checks that require hearing.",
  frightened: "You have disadvantage on ability checks and attack rolls while source is visible.",
  grappled: "Your speed becomes 0, and you can't benefit from any bonus to your speed.",
  incapacitated: "You can't take actions or reactions.",
  invisible: "You are unseen and unheard. Attack rolls have advantage, yours have disadvantage.",
  paralyzed: "You can't move or speak, automatically fail STR and DEX saves.",
  petrified: "You are transformed along with any non-magical object you're wearing. Incapacitated.",
  poisoned: "You have disadvantage on attack rolls and ability checks.",
  prone: "Ranged attacks have disadvantage if within 5 ft. Melee attacks have advantage within 5 ft.",
  restrained: "Speed becomes 0. Attack rolls have disadvantage, yours have advantage.",
  stunned: "You can't move or speak, automatically fail STR and DEX saves.",
  unconscious: "Incapacitated, can't move or speak. Unaware of surroundings. Falls prone.",
}

export type Condition = keyof typeof CONDITIONS

export function getConditionEffect(condition: Condition): string {
  return CONDITIONS[condition]
}

// Action economy for round
export interface RoundActions {
  actions: number // Usually 1
  bonusActions: number // Usually 0, some classes/abilities grant
  reactions: number // Usually 1
  movement: number // feet per round, usually 30
}

export function getDefaultRoundActions(characterClass?: string): RoundActions {
  // Some classes get bonus actions by default (monks, etc)
  const hasExtraBonus = ["Monk", "Rogue"].includes(characterClass || "")

  return {
    actions: 1,
    bonusActions: hasExtraBonus ? 1 : 0,
    reactions: 1,
    movement: 30, // feet
  }
}
