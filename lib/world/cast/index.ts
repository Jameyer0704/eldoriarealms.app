export {
  BRENNA_KESTREL,
  BRENNA_SABLE_CAST,
  SABLE_MARR,
} from "@/lib/world/cast/brenna-sable"
export { canonNpcIdForName, isCanonCastName } from "@/lib/world/cast/canonical-names"
export {
  EMERGENT_MEMORY_CAP,
  EMERGENT_NPC_CAP,
  EMERGENT_PROMPT_CHAR_BUDGET,
  MAX_NPC_NEW_TAGS_PER_TURN,
  applyEmergentRomancePromotion,
  applyNpcNewTag,
  canPromoteEmergentRomance,
  deriveEmergentGiftTastes,
  emergentNpcId,
  emergentPromptBudgetForPresent,
  emptyEmergentBond,
  evictEmergentNpcIfNeeded,
  extractNpcNewTags,
  formatEmergentNpcPromptLine,
  parseNpcNewTag,
  resolveEmergentGiftKind,
  trimEmergentMemory,
  validateEmergentNpc,
  type EmergentNpc,
  type EmergentNpcBond,
  type ParsedNpcNewTag,
} from "@/lib/world/cast/emergent-npcs"
export { giftTasteForLead, resolveCastLeadGiftKind } from "@/lib/world/cast/gift-taste"
export {
  CAST_LEAD_IDS,
  CAST_ROMANCE_LEADS,
  castLeadById,
  castLeadByNormalizedName,
  normalizeCastLeadName,
} from "@/lib/world/cast/leads"
export {
  assertAudienceParity,
  assertGenderDepthParity,
  countLeadsByGender,
  leadDepthMetrics,
} from "@/lib/world/cast/parity"
export { castDefinitionFromLead } from "@/lib/world/cast/lead-definition"
export { NON_ROMANCE_CAST_NPCS } from "@/lib/world/cast/non-romance-npcs"
export {
  SAGE_CONTENT_NPC_ID_ALIASES,
  resolveCastNpcId,
  isKnownCastNpcId,
} from "@/lib/world/cast/content-ids"
export {
  PORTRAIT_MOODS,
  PORTRAIT_SLUG_BY_CANON_ID,
  castPortraitAssetBasename,
  castPortraitWebPath,
  portraitSlugForCastId,
  type PortraitMood,
} from "@/lib/world/cast/portraits"
export {
  CAST_LEAD_QUEST_LINKS,
  allQuestIdsForLead,
  castLeadQuestLink,
  romanceQuestIdsForLead,
  type CastLeadQuestLink,
} from "@/lib/world/cast/quest-links"
export type {
  CastGender,
  CastLeadProfile,
  CastNpcDefinition,
  CastScheduleEntry,
  GiftTasteLists,
  MatureBeatMeta,
  RomanceArcStep,
} from "@/lib/world/cast/types"