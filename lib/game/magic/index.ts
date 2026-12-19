export {
  MAGIC_SCHOOLS,
  SCHOOL_DEFS,
  DEFAULT_MAGIC_AFFINITY,
  normalizeMagicAffinity,
  type MagicSchool,
  type MagicSchoolDef,
  type MagicStat,
} from "./schools"

export {
  SPELL_CATALOG,
  DUET_SPELLS,
  ALL_SPELLS,
  DUET_SPELL_UNLOCK_STAGE,
  getSpellById,
  spellsForSchool,
  catalogHasCoercion,
  type SpellDef,
  type SpellTier,
  type SpellCost,
} from "./spells"

export {
  MAX_STACKED_DICE_MODIFIER,
  GRIMOIRE_COPY,
  abilityModifier,
  bondResonanceCastBonus,
  buildSpellCastRoll,
  canCastDuetSpell,
  capStackedItemBonus,
  duetSpellUnlocked,
  formatSpellRollLine,
  resolveCastingModifier,
  resolveSpellCast,
  statModifierFromScores,
  type CastOutcomeKind,
  type CastRollResolution,
  type CastingModifierParts,
  type DuetCastContext,
  type ResolvedCastingModifier,
  type BuildCastRollInput,
} from "./casting"