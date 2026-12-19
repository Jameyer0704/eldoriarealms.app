export type {
  BossDef,
  BossPhaseDef,
  BossPhaseMode,
  BossTelegraph,
  BossWeakness,
  PlayerStance,
  TelegraphShape,
} from "./types"

export {
  ELDORIA_STORY_BOSSES,
  BOSS_ARCH_ARTIFICER_SOLA,
  BOSS_GENERAL_KORR,
  BOSS_HARBOR_BAILIFF_VANE,
  BOSS_LORD_INQUISITOR_MALCOR,
  BOSS_QUEEN_VESPERA,
  BOSS_SYLPHIRA,
  bossById,
  bossPhaseDef,
} from "./catalog"

export {
  PHASE_THRESHOLDS_THREE,
  PHASE_THRESHOLDS_TWO,
  detectPhaseTransition,
  hpRatio,
  maxPhaseForMode,
  phaseBreakpointHp,
  phaseFromHp,
  phaseProgress,
  phaseThresholds,
  type PhaseTransition,
} from "./phase"

export {
  TELEGRAPH_MAX_MS,
  TELEGRAPH_MIN_MS,
  PHASE_TRANSITION_MS,
  advanceTelegraph,
  isValidTelegraphDuration,
  normalizeTelegraphDuration,
  telegraphCssDuration,
  telegraphMotionClass,
  telegraphShapeIcon,
  type TelegraphTick,
} from "./telegraph"

export {
  bossArtPath,
  bossKeyartMobilePath,
  bossSpriteFallbackChain,
  resolveBossSpritePath,
  type BossArtSlug,
  type BossArtVariant,
} from "./art"

export {
  recommendStance,
  resolveCounter,
  weaknessesForPhase,
  type CounterAttempt,
  type CounterResult,
} from "./weakness"