export type RomanceStage =
  | "stranger"
  | "acquaintance"
  | "friend"
  | "spark"
  | "confidant"
  | "beloved"

export type QuestKind = "main" | "romance" | "faction" | "world" | "repeatable"

export type ResetCadence = "none" | "daily_utc" | "in_game_day"

export type StepCondition =
  | { type: "any"; conditions: StepCondition[] }
  | { type: "visit"; locationId: string }
  | { type: "talk"; npcId: string }
  | { type: "have_item"; itemId: string }
  | { type: "give_item"; itemId: string; npcId: string }
  | { type: "bond"; npcId: string; stage: RomanceStage }
  | { type: "check"; skill: string; dc: number }
  | { type: "flag"; flag: string }
  | { type: "choice"; decisionId: string }
  | { type: "defeat"; targetId: string }

export interface QuestChoice {
  branch: string
  text: string
  flags: string[]
  requiresBeloved?: boolean
  grantItems?: string[]
  check?: Extract<StepCondition, { type: "check" }>
  failForwardText?: string
  reward?: Pick<QuestRewards, "items" | "bond" | "factionRep" | "flags" | "unlocks">
}

export interface QuestStep {
  id: string
  title: string
  journalText: string
  locationId?: string
  roomId?: string
  milestoneStage?: RomanceStage
  npcIds?: string[]
  completeWhen: StepCondition
  next: string[] | { branch: string; options: Record<string, string | string[]> }
  choices?: QuestChoice[]
  requiresTime?: string[]
  failForwardText?: string
  grantItems?: string[]
  onComplete?: { type: "set_flag"; flag: string }[]
  failWhen?: StepCondition
  failHint?: string
}

export interface QuestRewards {
  xp?: number
  gold?: number
  items?: string[]
  bond?: { npcId: string; kind: string }[]
  factionRep?: { factionId: string; delta: number }[]
  flags?: string[]
  unlocks?: string[]
  text: string
}

/** Optional catalog metadata for the quest library (content loader supplies full steps). */
export interface QuestLibraryMeta {
  regionId?: string
  chapterMin?: number
  prerequisites?: QuestPrerequisite[]
  rumourFlags?: string[]
  repeatable?: { cadence: ResetCadence; maxCompletions?: number }
}

export type QuestPrerequisite =
  | { type: "chapter_min"; chapter: number }
  | { type: "quest_complete"; questId: string }
  | { type: "flag"; flag: string }
  | { type: "rumour"; rumourId: string }
  | { type: "region"; regionId: string }
  | { type: "boss_defeated"; bossFlag: string }

export interface QuestDef extends QuestLibraryMeta {
  id: string
  title: string
  kind: QuestKind
  summary: string
  romanceNpcId?: string
  factionId?: string
  startWhen: StepCondition | "campaign_start"
  steps: QuestStep[]
  startStepId: string
  rewards: QuestRewards
}

export interface QuestProgress {
  questId: string
  status: "available" | "active" | "complete" | "failed" | "expired"
  currentStepIds: string[]
  doneStepIds: string[]
  branchChoices: Record<string, string>
  updatedTurn: number
  failHint?: string
  completionCount?: number
  lastCompletedTurn?: number
  lastCompletedUtcDay?: string
  lastCompletedGameDay?: number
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
  loc_harbor_vaults: "Harbor Vaults",
  loc_ysras_cove: "Ysra's Cove",
  loc_rv_lantern_bridge: "Lantern Bridge",
  loc_rv_cider_cellar: "Cider Cellar",
  loc_rv_tarnished_flagon: "The Tarnished Flagon",
  loc_rv_quays: "Rivervale Quays",
  loc_rv_priory: "Rivervale Priory",
  loc_rv_hesk_orchard: "Hesk Orchard",
  loc_ll_masked_gallery: "Masked Gallery",
  loc_ll_palace_balcony: "Palace Balcony",
  loc_ll_queen_hall: "Queen's Hall",
  loc_sg_memory_vault: "Memory Vault",
  loc_sg_moonwell: "Moonwell",
  loc_sg_starfall_stacks: "Starfall Stacks",
  loc_fh_wolf_gate: "Wolf Gate",
  loc_fh_mead_hall: "Mead Hall",
  loc_fh_battlements: "Frosthold Battlements",
  loc_ef_ironspire: "Ironspire",
  loc_ef_magma_terrace: "Magma Terrace",
  loc_ef_forge_hearth: "Forge Hearth",
  loc_sw_forest_edge: "Silkwood Edge",
  loc_sw_briar_court: "Briar Court",
  loc_sw_shifting_path: "Shifting Path",
  loc_am_cinderwatch: "Cinderwatch",
  loc_am_hollow_dais: "Hollow Dais",
  loc_am_ridge: "Red Ridge",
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
  return STAGE_ORDER.includes(needed) && STAGE_ORDER.indexOf(current) >= STAGE_ORDER.indexOf(needed)
}
