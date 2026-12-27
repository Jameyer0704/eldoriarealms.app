import type { QuestDef, QuestProgress } from "@/lib/game/quests/types"
import type { GuidanceMode, LearnTooltipId } from "@/lib/game/content/rules-glossary"

export const LEARN_PROGRESS_VERSION = 1 as const
export const LEARN_MEMORY_KEY = "learn"
export const LEARN_SIGNAL_EVENT = "eldoria:learn-signal"
export const LEARN_FIGHT_HOOK_EVENT = "eldoria:learn-fight-hook"
export const LEARN_STORAGE_PREFIX = "eldoria:learn:v1:"

export type LearnTutorialStatus = "offered" | "active" | "skipped" | "complete"

export type LearnSignal =
  | { type: "move" }
  | { type: "talk"; npcId?: string; hotspotId?: string }
  | { type: "inspect"; hotspotId?: string }
  | { type: "pickup"; itemId?: string; hotspotId?: string }
  | { type: "journal" }
  | { type: "dice"; skill?: string; dc?: number; success?: boolean }
  | { type: "fight" }
  | { type: "next" }
  | { type: "visit"; locationId: string }
  | { type: "tooltip_seen"; tooltipId: LearnTooltipId }

export interface LearnWorldSnapshot {
  locationId: string
  flags: string[]
  itemIds: string[]
  talkedNpcIds: string[]
  lastDice?: { skill: string; dc: number; success: boolean }
}

export interface LearnProgress {
  version: typeof LEARN_PROGRESS_VERSION
  tutorialStatus: LearnTutorialStatus
  quest: QuestProgress
  seenTooltips: LearnTooltipId[]
  dismissedTooltips: LearnTooltipId[]
  guidance: GuidanceMode
  glossaryOpened: boolean
  controlsSeen: boolean
  hintsShown: number
}

export interface LearnQuestAdapter {
  def: QuestDef
  start: () => QuestProgress
}

export type { QuestDef, QuestProgress }
