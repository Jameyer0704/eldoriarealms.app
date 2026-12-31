import type { AnimState, Vec3 } from "@/lib/world3d/types"
import type {
  CombatActionKind,
  CombatEncounter,
  CombatFeedback,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatSpellOption,
  CombatStatus,
  EnemyIntent,
} from "@/lib/game/combat/types"

/** Tactical cell on the combat grid. Row grows toward +Z, col toward +X. */
export type GridCell = { row: number; col: number }

export type CombatGridDef = {
  cols: number
  rows: number
  cellSize: number
  /** Blocked cell keys `"row,col"` (pillars, crates). */
  blocked: string[]
}

export type CombatCameraShot =
  | "establish"
  | "active-unit"
  | "move"
  | "attack"
  | "cast"
  | "impact"
  | "enemy-intent"
  | "victory"
  | "defeat"

/**
 * Desired camera framing for E1's rig. Combat3d exports the cue; the world
 * camera consumes `lookAt`, `followIds`, `distance`, and `height`.
 */
export type CombatCameraCue = {
  shot: CombatCameraShot
  lookAt: Vec3
  followIds: string[]
  distance: number
  height: number
}

export type CombatHighlight = "none" | "active" | "hover" | "target" | "ally"

export type CombatSceneUnit = {
  id: string
  name: string
  team: "player" | "enemy"
  kind: "player" | "enemy"
  position: Vec3
  cell: GridCell
  facing: number
  hp: number
  maxHp: number
  ac: number
  anim: AnimState
  active: boolean
  intent?: EnemyIntent
  highlight: CombatHighlight
}

export type CombatFloatKind = "damage" | "heal" | "miss" | "crit" | "info"

export type CombatFloat = {
  id: string
  kind: CombatFloatKind
  text: string
  amount?: number
  targetId: string
  position: Vec3
  bornAt: number
}

export type CombatTurnBanner = {
  text: string
  tone: "player" | "enemy" | "victory" | "defeat" | "fled"
}

export type CombatTargetingMode = "move" | "attack" | "spell" | "none"

export type CombatHoverPreview = {
  targetId: string | null
  targetName: string | null
  hitChance: number | null
  inRange: boolean
  label: string | null
}

export type CombatSpellProfile = {
  id: string
  rangeCells: number
  aoeRadius: number
  targeting: "enemy" | "self" | "cell"
}

/**
 * In-world combat view-model. `WorldCanvasProps.combat` carries this object.
 * Spatial overlays live here; HP, slots, loot, and hit results come from the
 * authoritative encounter, never from the view.
 */
export type CombatSceneState = {
  encounterId: string
  status: CombatStatus
  round: number
  activeFighterId: string | null
  order: string[]
  units: CombatSceneUnit[]
  grid: CombatGridDef
  reachable: string[]
  pathPreview: GridCell[]
  attackRange: string[]
  spellRange: string[]
  aoeCells: string[]
  hover: CombatHoverPreview
  selectedTargetId: string | null
  targeting: CombatTargetingMode
  pendingSpellId: string | null
  camera: CombatCameraCue
  floats: CombatFloat[]
  banner: CombatTurnBanner | null
  outcome: CombatStatus | null
  animByActorId: Record<string, AnimState>
  moveLeft: number
  critFlash: boolean
  lastFeedback: CombatFeedback | null
  encounter: CombatEncounter
}

export type CombatBeatKind =
  | "banner"
  | "intent"
  | "move"
  | "attack"
  | "cast"
  | "block"
  | "hit"
  | "miss"
  | "heal"
  | "death"
  | "victory"
  | "defeat"
  | "fled"

export type CombatBeat = {
  kind: CombatBeatKind
  actorId?: string
  targetId?: string
  path?: GridCell[]
  float?: Omit<CombatFloat, "id" | "bornAt" | "position"> & { targetId: string }
  anims?: Record<string, AnimState>
  camera?: CombatCameraCue
  banner?: CombatTurnBanner
  cells?: Record<string, GridCell>
  facing?: Record<string, number>
  encounter?: CombatEncounter
  player?: CombatPlayerSnapshot
  inventory?: CombatGearItem[]
  crit?: boolean
}

export type CombatSession = {
  memory: Record<string, unknown>
  player: CombatPlayerSnapshot
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  encounter: CombatEncounter
  grid: CombatGridDef
  cells: Record<string, GridCell>
  facing: Record<string, number>
  moveLeft: number
  selectedTargetId: string | null
  hoveredCell: GridCell | null
  hoveredTargetId: string | null
  pendingSpellId: string | null
  targeting: CombatTargetingMode
  floats: CombatFloat[]
  banner: CombatTurnBanner | null
  anims: Record<string, AnimState>
  camera: CombatCameraCue
  presenting: boolean
  notice: string
  critFlash: boolean
  actedThisTurn: boolean
}

export type CombatStartEnemy = {
  template: {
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
  cell: GridCell
}

export type { AnimState, CombatActionKind, CombatEncounter, CombatSpellOption, Vec3 }
