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
export { assertAudienceParity, countLeadsByGender } from "@/lib/world/cast/parity"
export type {
  CastGender,
  CastLeadProfile,
  CastScheduleEntry,
  GiftTasteLists,
  MatureBeatMeta,
  RomanceArcStep,
} from "@/lib/world/cast/types"