import type { SceneStageCombat } from "@/components/stage/types"

export type CombatTeam = "player" | "enemy"
export type CombatStatus = "active" | "victory" | "defeat" | "fled"
export type CombatActionKind = "attack" | "spell" | "defend" | "item" | "flee"
export type SlotMap = Record<string, number>

export type CombatGearItem = {
  id: string
  name: string
  itemType: string
  equipped: boolean
  quantity?: number
  armorBonus?: number
  armorCategory?: "light" | "medium" | "heavy" | "shield"
  maxDexBonus?: number
  healExpr?: string
}

export type CombatSpellOption = {
  id: string
  name: string
  level: number
  damage?: string
  healing?: string
  attack?: boolean
}

export type EnemyIntent = {
  kind: "attack" | "heavy" | "guard"
  label: string
}

export type CombatFighter = {
  id: string
  name: string
  team: CombatTeam
  enemyId?: string
  portraitSrc?: string
  hp: number
  maxHp: number
  ac: number
  initiative: number
  dexMod: number
  attackBonus: number
  damageExpr: string
  intent?: EnemyIntent
}

export type CombatRollBreakdown = {
  die: "d20"
  natural: number
  modifiers: Array<{ label: string; value: number }>
  total: number
  targetAc?: number
  hit?: boolean
  critical?: boolean
  fumble?: boolean
}

export type CombatFeedback = {
  kind: "damage" | "heal" | "miss" | "defend" | "flee" | "info"
  amount?: number
  targetName: string
  text: string
}

export type CombatLootItem = {
  id: string
  name: string
  itemType: string
  quantity: number
}

export type CombatEncounter = {
  id: string
  registered: true
  ownerPlayerId: string
  revision: number
  seed: string
  status: CombatStatus
  round: number
  turnIndex: number
  order: string[]
  fighters: CombatFighter[]
  playerDefending: boolean
  lastRoll: CombatRollBreakdown | null
  lastFeedback: CombatFeedback | null
  loot: CombatLootItem[]
  gold: number
  xp: number
}

export type CombatPlayerSnapshot = {
  id: string
  name: string
  characterClass: string
  level: number
  hp: number
  maxHp: number
  storedAc: number
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
  spellSlots: SlotMap
  spellSlotsMax: SlotMap
  gold: number
  xp: number
}

export type CombatEnemyTemplate = {
  id: string
  name: string
  enemyId?: string
  portraitSrc?: string
  ac: number
  maxHp: number
  dexMod: number
  attackBonus: number
  damageExpr: string
}

export type CombatActionRequest =
  | { kind: "attack"; targetId?: string }
  | { kind: "spell"; spellId: string; targetId?: string }
  | { kind: "defend" }
  | { kind: "item"; itemId: string }
  | { kind: "flee" }

export type CombatRng = {
  d20: () => number
  die: (sides: number) => number
}

export type CombatTurnResult = {
  encounter: CombatEncounter
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  refused?: string
  stageCombat: SceneStageCombat | null
}

export type CombatStartInput = {
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  enemy: CombatEnemyTemplate
  ownerPlayerId: string
  seed: string
  rng: CombatRng
}

export type CombatResolveInput = {
  encounter: CombatEncounter
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  action: CombatActionRequest
  rng: CombatRng
}
