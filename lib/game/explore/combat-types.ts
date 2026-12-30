import { z } from "zod"
import type { DifficultyMode } from "@/lib/game/difficulty"
import type { BossDef } from "@/lib/game/bosses"
import type { GridCell } from "@/lib/game/explore/path"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS, type PlayerAction } from "@/lib/game/explore/schema"

const damage = z.string().regex(/^[1-9]\d?d[1-9]\d?(?:[+-]\d+)?$/)
const fighter = z.object({
  id: z.string().min(1),
  name: z.string(),
  team: z.enum(["player", "enemy"]),
  cell: z.object({
    row: z.number().int().min(0).lt(EXPLORE_WALK_ROWS),
    col: z.number().int().min(0).lt(EXPLORE_WALK_COLS),
  }),
  ac: z.number().int(),
  maxHp: z.number().int().positive(),
  hp: z.number().int().nonnegative(),
  initiative: z.number().int(),
  dexMod: z.number().int(),
  attackBonus: z.number().int(),
  damageExpr: damage,
  attacksPerAction: z.number().int().min(1).max(4).optional(),
  cantrip: z.object({ attackBonus: z.number().int(), damageExpr: damage }).optional(),
  bossId: z.string().optional(),
  enemyTemplateId: z.string().optional(),
  canTalk: z.boolean().optional(),
})

export const combatSaveSchema = z.object({
  encounterId: z.string().min(1),
  locationId: z.string().min(1),
  ownerPlayerId: z.string().optional(),
  revision: z.number().int().nonnegative().default(0),
  characterClass: z.string().optional(),
  difficultyMode: z.enum(["story", "standard", "hard"]).default("standard"),
  rescuesUsed: z.number().int().nonnegative().default(0),
  round: z.number().int().positive(),
  turnIndex: z.number().int().nonnegative(),
  order: z.array(z.string()).min(2),
  fighters: z.array(fighter).min(2),
  clientTurn: z.number().int().nonnegative(),
  seed: z.string(),
  movementRemaining: z.number().int().nonnegative(),
  actionRemaining: z.number().int().min(0).max(1),
  extraAttacksRemaining: z.number().int().min(0).max(3).default(0),
  bonusActionRemaining: z.number().int().nonnegative(),
  reactionAvailable: z.boolean(),
  playerSecondWindUsed: z.boolean(),
  status: z.enum(["active", "victory", "defeat", "fled"]),
  initiativeKey: z.string(),
})

export type ExploreCombatFighter = z.infer<typeof fighter>
export type CombatTeam = ExploreCombatFighter["team"]
export type ExploreCombatPhase = z.infer<typeof combatSaveSchema> & { bossDef?: BossDef }

export type CombatHero = {
  character_name: string
  character_class: string
  level: number
  hit_points: number
  max_hit_points: number
  armor_class: number
  strength: number
  dexterity: number
  intelligence: number
  wisdom: number
  charisma: number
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
  hero?: CombatHero
  ownerPlayerId?: string
  difficultyMode?: DifficultyMode
  rescuesUsed?: number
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
    critical?: boolean
    damage?: number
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
}

export const COMBAT_END_TURN_CHOICE = "explore_combat_end_turn"
export const COMBAT_DASH_CHOICE = "explore_combat_dash"
export const COMBAT_FLEE_CHOICE = "explore_combat_flee"
