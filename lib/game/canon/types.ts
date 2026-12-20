import type { StoryMemory } from "@/lib/game/story-memory"
import type { TimeOfDay } from "@/lib/game/world-clock"

export type CanonVersion = 2
export type WoundSeverity = "scratch" | "bleeding" | "scarred" | "cursed"
export type BossStatus =
  | "unmet"
  | "active"
  | "phase_2"
  | "phase_3"
  | "defeated"
  | "spared"
  | "escaped"

export type CanonFactScope = "world" | "npc" | "heroine" | "quest" | "romance"

export interface HeroineCanon {
  name: string
  pronouns: string
  archetype: string
  origin: string
  appearanceSummary: string
  reputation: Record<string, number>
  titles: string[]
  wounds: Array<{
    id: string
    label: string
    severity: WoundSeverity
    source: string
    turnInflicted: number
    healed: boolean
  }>
  secretsKnown: string[]
  vows: Array<{
    id: string
    withNpcId: string
    text: string
    status: "open" | "kept" | "broken"
    turn: number
  }>
  magicAffinity?: { school: string; resonanceNpcId?: string; corruption: number }
}

export interface WorldCanon {
  clock: { day: number; time: TimeOfDay; turnCount: number }
  currentLocationId: string
  currentRoomId: string
  discoveredLocationIds: string[]
  revealedExitKeys: string[]
  worldFlags: Record<string, boolean | string | number>
  factionTensions: Record<string, number>
  deadNpcIds: string[]
  bosses: Record<
    string,
    {
      id: string
      status: BossStatus
      hpCurrent: number
      hpMax: number
      phase: 1 | 2 | 3
      lastSeenLocationId?: string
      defeatedTurn?: number
      lootClaimed: boolean
    }
  >
}

export interface CanonFact {
  id: string
  scope: CanonFactScope
  subjectId?: string
  text: string
  turn: number
  weight: 1 | 2 | 3
  pinned?: boolean
}

export interface CanonRollingSummary {
  text: string
  throughTurn: number
  chapterIndex: number
  openCliffhanger?: string
}

/** Persisted on `story_memory` alongside `version: 1`. */
export type CanonFields = {
  canonVersion: CanonVersion
  heroine: HeroineCanon
  world: WorldCanon
  canonFacts: CanonFact[]
  rollingSummary: CanonRollingSummary
}

export type StoryMemoryWithCanon = StoryMemory & Partial<CanonFields>

export interface CanonHeroPromptSlice {
  name: string
  hp: number
  maxHp: number
  ac: number
  spellSlotsLine: string
}

export interface ParseCanonTagsResult {
  facts: ParsedFactTag[]
  wounds: ParsedWoundTag[]
  vows: ParsedVowTag[]
  flags: ParsedFlagTag[]
  boss: ParsedBossTag[]
  itemUsed: ParsedItemStoryTag[]
  itemGainedStory: ParsedItemStoryTag[]
  quests: ParsedQuestTag[]
  callbacks: ParsedCallbackTag[]
  rejected: Array<{ raw: string; reason: string }>
}

export interface ParsedFactTag {
  scope: CanonFactScope
  subjectId?: string
  weight: 1 | 2 | 3
  text: string
  raw: string
}

export interface ParsedWoundTag {
  action: "add" | "heal"
  id: string
  severity?: WoundSeverity
  label: string
  raw: string
}

export interface ParsedVowTag {
  status: "open" | "kept" | "broken"
  npcId: string
  text: string
  raw: string
}

export interface ParsedFlagTag {
  key: string
  value: boolean | string | number
  raw: string
}

export interface ParsedBossTag {
  bossId: string
  action: "damage" | "phase_trigger" | "spare" | "escape"
  amount?: number
  raw: string
}

export interface ParsedItemStoryTag {
  storyItemId: string
  raw: string
}

export interface ParsedQuestTag {
  questId: string
  stepId: string
  raw: string
}

export interface ParsedCallbackTag {
  decisionId: string
  consequence: string
  raw: string
}

export interface CanonTurnMechanics {
  damageTaken: number
  healed: number
  shortRest: boolean
  longRest: boolean
  newLocation?: string
  /** Player row location saved from resolveMapArrival (may differ from DM tag spelling). */
  mapArrival?: string
  inventoryStoryItemIds: string[]
}

export interface CanonValidationResult {
  accepted: ParseCanonTagsResult
  rejected: Array<{ tag: string; reason: string }>
  violations: Array<{ code: string; detail: string }>
}