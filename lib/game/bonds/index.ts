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
export { nextRomanceStage, qualifiesConfession, stageIndex } from "./stage-gates"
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