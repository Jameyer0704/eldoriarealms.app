export type {
  BossStatus,
  CanonFact,
  CanonFields,
  CanonHeroPromptSlice,
  CanonRollingSummary,
  CanonTurnMechanics,
  CanonValidationResult,
  HeroineCanon,
  ParseCanonTagsResult,
  StoryMemoryWithCanon,
  WoundSeverity,
  WorldCanon,
} from "@/lib/game/canon/types"
export {
  bumpCanonTurnCount,
  canonHydrateHeroFields,
  defaultCanonFields,
  hydrateCanonFields,
} from "@/lib/game/canon/migrate"
export {
  CANON_TAG_STRIP_PATTERNS,
  parseCanonTags,
  stripCanonTags,
} from "@/lib/game/canon/parse-tags"
export { validateTurnAgainstCanon } from "@/lib/game/canon/validate"
export { applyCanonTags } from "@/lib/game/canon/apply"
export {
  buildCanonContext,
  CANON_CONTEXT_CHAR_CAP,
  CANON_TAG_PROMPT,
  truncateCanonBlock,
} from "@/lib/game/canon/build-context"
export { buildFlagAllowlist } from "@/lib/game/canon/flags-allowlist"
export { factOverlap, mergeOrAppendFact } from "@/lib/game/canon/facts"