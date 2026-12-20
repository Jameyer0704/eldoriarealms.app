import type { BossDef } from "@/lib/game/bosses"
import type { GridCell } from "@/lib/game/explore/path"
import type { PlayerAction } from "@/lib/game/explore/schema"

export type CombatTeam = "player" | "enemy"

export type ExploreCombatFighter = {
  id: string
  name: string
  team: CombatTeam
  cell: GridCell
  ac: number
  maxHp: number
  hp: number
  initiative: number
  dexMod: number
  attackBonus: number
  /** Mock weapon damage expression e.g. 1d6+2 */
  damageExpr: string
  bossId?: string
  enemyTemplateId?: string
  canTalk?: boolean
}

export type ExploreCombatPhase = {
  encounterId: string
  locationId: string
  round: number
  turnIndex: number
  order: string[]
  fighters: ExploreCombatFighter[]
  bossDef?: BossDef
  /** Story turn counted when combat started */
  clientTurn: number
  seed: string
  movementRemaining: number
  actionRemaining: number
  bonusActionRemaining: number
  reactionAvailable: boolean
  playerSecondWindUsed: boolean
  status: "active" | "victory" | "defeat" | "fled"
  /** Persisted stable initiative key for reload tests */
  initiativeKey: string
  pendingRoll?: {
    purpose: string
    modifier: number
    dcOrAc: number
    kind: "attack" | "save"
    targetId: string
  }
}

export type CombatStartSource = "hotspot" | "spawn" | "ambush" | "story"

export type CombatStartInput = {
  sessionId: string
  locationId: string
  source: CombatStartSource
  enemyIds: string[]
  bossId?: string
  playerCell: GridCell
  seed: string
  clientTurn: number
  characterClass?: string
}

export type EngineEffect =
  | { type: "start_combat"; encounterId: string }
  | { type: "flag"; key: string; value: boolean | string | number }
  | { type: "gold"; delta: number }
  | { type: "end_combat"; victory: boolean }

export type CombatActionResult = {
  actionId: string
  applied: EngineEffect[]
  refused?: { reason: string }
  narrationHint: string
  roll?: {
    d20: number
    modifier: number
    total: number
    success: boolean
    label: string
  }
  combat?: ExploreCombatPhase | null
  ui?: {
    banner?: string
    hitChanceLine?: string
    violenceLine?: string
    phaseTransition?: boolean
  }
}

export type CombatResolveContext = {
  action: PlayerAction
  combat: ExploreCombatPhase
  contentMode: "standard" | "mature"
  gearDiceBonus?: number
  characterClass?: string
  difficultyMode?: "story" | "standard" | "hard"
  characterName?: string
  maxHitPoints?: number
  rescuesUsed?: number
}

export const COMBAT_END_TURN_CHOICE = "explore_combat_end_turn"
export const COMBAT_DASH_CHOICE = "explore_combat_dash"