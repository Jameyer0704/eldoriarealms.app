export type {
  ApplyBondEventInput,
  ApplyBondEventResult,
  BondMeters,
  Meter,
  NpcBondFields,
  NpcEventKind,
  NpcMemoryEntry,
  ParsedBondTag,
  RomanceStage,
} from "./types"

export { applyBondEvent } from "./apply-bond-event"
export {
  affinityWord,
  meterLabel,
  stageLabel,
  tensionWord,
  trustWord,
} from "./meter-words"
export { parseBondTags, stripBondTags } from "./parse-bond-tags"
export {
  findRomanceMilestoneNpc,
  nextRomanceStage,
  qualifiesConfession,
  romanceMilestoneReady,
  stageIndex,
} from "./stage-gates"
export { diffBondWordNotes, type BondWordNote } from "./bond-word-deltas"
export { applyRomanceDecline } from "./romance-decline"
export { bondDefaultsFromRaw } from "./defaults"
export { resolveGiftKind, isGiftOfferText } from "./gift-taste"
export { buildBondPromptContext, BOND_TAG_INSTRUCTION, bondContextBlockForNpc } from "./prompt-context"
export {
  milestoneCopyForStage,
  milestonePromptLabel,
  MILESTONE_BUTTONS,
  matureMilestoneAllowed,
} from "./milestone-copy"
export { applyBondTagsToMemory, type ApplyBondTagsOptions } from "./apply-bond-tags"
export {
  SLICE_ROMANCE_COMPANION_ID,
  applyCompanionTalk,
  assertRomanceCompanionAdult,
  listRomanceCompanions,
  romanceCompanionById,
  type CompanionTalkInput,
  type RomanceCompanionProfile,
} from "./companions"
export {
  RELATIONSHIP_SAVE_VERSION,
  hydrateRelationshipState,
  serializeRelationshipState,
  type RelationshipCompanionSave,
  type RelationshipSaveV1,
} from "./relationship-save"
export {
  COMPANION_MILESTONE_IDS,
  applyCompanionGift,
  applyCompanionJealousy,
  companionIsFollowing,
  companionMilestoneBeat,
  setCompanionFollow,
  unlockCompanionMilestones,
  type CompanionGiftInput,
  type CompanionJealousyRow,
  type CompanionMilestoneBeat,
  type CompanionMilestoneId,
} from "./companion-romance"