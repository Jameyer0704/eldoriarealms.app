export type {
  CombatBeat,
  CombatCameraCue,
  CombatCameraShot,
  CombatFloat,
  CombatGridDef,
  CombatHoverPreview,
  CombatSceneState,
  CombatSceneUnit,
  CombatSession,
  CombatSpellProfile,
  CombatStartEnemy,
  CombatTargetingMode,
  CombatTurnBanner,
  GridCell,
} from "@/lib/world3d/combat3d/types"

export {
  COMBAT_MOVE_CELLS,
  COURTYARD_GRID,
  MELEE_REACH_CELLS,
  approachPath,
  cellKey,
  cellToWorld,
  cellsInRadius,
  cellsInRange,
  chebyshev,
  combatPath,
  cellsEqual,
  facingToward,
  occupiedKeys,
  parseCellKey,
  reachableCells,
  worldToCell,
} from "@/lib/world3d/combat3d/grid"

export {
  SPELL_PROFILES,
  formatHitChance,
  inMeleeRange,
  inSpellRange,
  livingEnemyAt,
  nearestLivingEnemy,
  playerSpellAttackBonus,
  previewHitChance,
  spellProfile,
} from "@/lib/world3d/combat3d/targeting"

export { desiredCombatCamera } from "@/lib/world3d/combat3d/camera"
export { animForFeedback, idleAnims, withDeaths } from "@/lib/world3d/combat3d/anim"
export { floatFromFeedback, pruneFloats } from "@/lib/world3d/combat3d/floats"
export { buildCombatSceneState } from "@/lib/world3d/combat3d/scene"
export { presentEncounterDelta, sessionFromEncounter } from "@/lib/world3d/combat3d/live"
export {
  DEMO_BAG,
  DEMO_PLAYER,
  DEMO_PLAYER_CELL,
  DEMO_SPELLS,
  DEMO_THUGS,
  actSceneCombat,
  applyBeatToSession,
  bannerFor,
  closeForMelee,
  endSceneTurn,
  hoverScene,
  movePlayer,
  sceneAc,
  selectSceneTarget,
  setSceneTargeting,
  startSceneCombat,
} from "@/lib/world3d/combat3d/session"
