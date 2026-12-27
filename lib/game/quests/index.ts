export * from "@/lib/game/quests/types"
export { AUTHORED_QUESTS, ALL_QUEST_DEFS, questDefById, stepDef } from "@/lib/game/quests/authored"
export { LIBRARY_QUEST_DEFS } from "@/lib/game/quests/library-quests"
export { QUEST_LIBRARY_INDEX, libraryIndexById } from "@/lib/game/quests/library-catalog"
export {
  MAIN_STORY_CHAPTERS,
  readChapterIndex,
  applyBossDefeatHook,
  canAdvanceToChapter,
  milestoneGatePassed,
} from "@/lib/game/quests/main-story"
export {
  buildPrerequisiteContext,
  evaluatePrerequisites,
  questLibraryPrerequisitesMet,
} from "@/lib/game/quests/prerequisites"
export { calculateQuestRewards, rewardSummaryText } from "@/lib/game/quests/rewards"
export {
  discoverQuestIdsFromRumours,
  applyRumourQuestDiscovery,
  RUMOUR_QUEST_LINKS,
} from "@/lib/game/quests/rumour-discovery"
export {
  maintainQuestLibrary,
  finalizeQuestCompletion,
} from "@/lib/game/quests/library-engine"
export {
  readGrantedQuestRewardKeys,
  recordGrantedQuestRewardKeys,
  settleQuestTurnGrants,
} from "@/lib/game/quests/reward-grants"
export {
  evaluateQuestTurn,
  parseQuestTags,
  stripQuestTags,
  parseRumourTags,
  stripRumourTags,
  parseBeatTags,
  stripBeatTags,
  questPromptContext,
  readQuestProgress,
  type QuestTurnInput,
  type QuestTurnResult,
  type QuestNotePayload,
} from "@/lib/game/quests/evaluate"
export {
  readQuestFlags,
  writeQuestFlags,
  readRumours,
  readStoryBeats,
  readTrackedQuestId,
  setTrackedQuestId,
} from "@/lib/game/quests/progress"
export { npcRomanceStage } from "@/lib/game/quests/bond-stage-stub"
export {
  pinQuest,
  unpinQuest,
  readPinnedQuestId,
  journalPinView,
  type JournalPinView,
} from "@/lib/game/quests/journal-pin"
export {
  QUEST_ITEM_HOOK,
  QUEST_SAVE_HOOK,
  QUEST_COMBAT_HOOK,
  type QuestItemRewardHook,
  type QuestSaveHook,
  type QuestSaveSlice,
  type QuestCombatHook,
} from "@/lib/game/quests/hooks"
export {
  SLICE_MAIN_QUEST,
  SLICE_MAIN_QUEST_ID,
  QUESTLINE_MAIN_QUESTS,
  QUESTLINE_COMPANION_QUESTS,
  QUESTLINE_SIDE_TEMPLATES,
  instantiateSideQuest,
  instantiateSideQuests,
} from "@/lib/game/content/quests"
export { validateQuestGraph, type QuestGraphIssue, type QuestGraphValidation } from "@/lib/game/quests/graph"
export {
  questNarratorContext,
  validateDmQuestProposal,
  parseDmQuestProposalTags,
  DM_QUEST_PROPOSAL_INSTRUCTION,
  type DmQuestProposalInput,
  type DmQuestProposalResult,
} from "@/lib/game/quests/dm-proposal"
export { canonicalQuestLocationId } from "@/lib/game/quests/world-stub"
export {
  readQuestLocationId,
  memoryHasStoryItem,
  readClockDay,
} from "@/lib/game/quests/world-stub"