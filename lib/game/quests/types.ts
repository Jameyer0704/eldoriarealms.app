export type RomanceStage =
  | "stranger"
  | "acquaintance"
  | "friend"
  | "spark"
  | "confidant"
  | "beloved"

export type QuestKind = "main" | "romance" | "faction"

export type StepCondition =
  | { type: "visit"; locationId: string }
  | { type: "talk"; npcId: string }
  | { type: "have_item"; itemId: string }
  | { type: "give_item"; itemId: string; npcId: string }
  | { type: "bond"; npcId: string; stage: RomanceStage }
  | { type: "check"; skill: string; dc: number }
  | { type: "flag"; flag: string }
  | { type: "choice"; decisionId: string }

export interface QuestStep {
  id: string
  title: string
  journalText: string
  locationId?: string
  npcIds?: string[]
  completeWhen: StepCondition
  next: string[] | { branch: string; options: Record<string, string> }
  onComplete?: { type: "set_flag"; flag: string }[]
}

export interface QuestDef {
  id: string
  title: string
  kind: QuestKind
  summary: string
  romanceNpcId?: string
  factionId?: string
  startWhen: StepCondition | "campaign_start"
  steps: QuestStep[]
  startStepId: string
  rewards: {
    items?: string[]
    bond?: { npcId: string; kind: string }[]
    unlocks?: string[]
    text: string
  }
}

export interface QuestProgress {
  questId: string
  status: "available" | "active" | "complete" | "failed"
  currentStepIds: string[]
  doneStepIds: string[]
  branchChoices: Record<string, string>
  updatedTurn: number
  failHint?: string
}

export const QUEST_LOCATION_LABELS: Record<string, string> = {
  loc_harbor_docks: "Harbor Docks",
  loc_lantern_lark: "The Lantern & Lark",
  loc_moon_garden: "Moon Garden",
  loc_tide_observatory: "Tide Observatory",
  loc_salt_market: "Salt Market",
  loc_maren_manor: "Maren Manor",
  loc_moonpetal_grove: "Moonpetal Grove",
  loc_salt_archive: "Salt Archive",
  loc_sunken_court: "The Sunken Court",
}

const STAGE_ORDER: RomanceStage[] = [
  "stranger",
  "acquaintance",
  "friend",
  "spark",
  "confidant",
  "beloved",
]

export function romanceStageAtLeast(current: RomanceStage, needed: RomanceStage): boolean {
  return STAGE_ORDER.indexOf(current) >= STAGE_ORDER.indexOf(needed)
}