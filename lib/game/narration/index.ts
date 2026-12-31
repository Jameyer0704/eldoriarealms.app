export { NARRATION_BANNED_PHRASES, bannedPhraseHits, hasAsYouTick } from "@/lib/game/narration/banned"
export { planNarrationPromptCache, joinCachedPrompt } from "@/lib/game/narration/cache"
export {
  LOOK_A_TAG,
  choicesAreDistinct,
  ensureThreePathChoices,
  fallbackPathChoices,
  formatChoiceBlock,
  formatChoiceLine,
  lookASkillTag,
  parseNarrationChoice,
  parseSkillTag,
} from "@/lib/game/narration/choices"
export { buildAuthoritativeFactsBlock, factsFingerprint } from "@/lib/game/narration/facts"
export {
  compressChatHistory,
  continuityPromptBlock,
  summarizeOlderTurns,
} from "@/lib/game/narration/memory"
export { finalizeNarrationTurn, runNarrationTurn } from "@/lib/game/narration/pipeline"
export { checkNarrationTurn, findNarrationContradictions } from "@/lib/game/narration/postcheck"
export { polishNarrationProse, repairNarrationAgainstFacts } from "@/lib/game/narration/repair"
export {
  BG3_CHOICE_CONTRACT,
  buildBg3NarratorGuide,
  buildContinuityInstruction,
} from "@/lib/game/narration/prompt"
export type {
  NarrationCheckResult,
  NarrationChoice,
  NarrationGenerator,
  NarrationNpcVoice,
  NarrationTurnOutput,
} from "@/lib/game/narration/types"
export { buildNpcVoiceBlock, npcVoicesFromMemory } from "@/lib/game/narration/voice"
