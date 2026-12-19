export type RelationshipModel = "undecided" | "exclusive" | "polyamorous"

export type HomeTier = "room" | "cottage" | "townhouse" | "manor"

export interface ProceduralLocation {
  id: string
  name: string
  regionId: string
  kind: string
  parentLocationId: string
  atmosphereDay: string
  atmosphereNight: string
  createdTurn: number
  visitedCount: number
}

export interface PlayerHome {
  id: string
  name: string
  locationId: string
  tier: HomeTier
  decor: string[]
  residentNpcIds: string[]
  acquiredTurn: number
}

export interface FactionMembership {
  factionId: string
  rank: 0 | 1 | 2 | 3 | 4
  joinedTurn: number
  leftTurn?: number
}

export interface JobState {
  id: string
  title: string
  locationId: string
  payGp: number
  lastWorkedDay: number
}

export interface OpenWorldState {
  proceduralLocations: ProceduralLocation[]
  homes: PlayerHome[]
  factions: FactionMembership[]
  relationshipModel: RelationshipModel
  primaryPartnerId?: string
  bondedPartnerIds: string[]
  jobs: JobState[]
  craftedItemsCount: number
  /** In-game day of last craft (economy cap). */
  lastCraftDay?: number
}

export type OpenIntent =
  | "procedural_travel"
  | "home"
  | "faction"
  | "relationship_model"
  | "bond_vow"
  | "job"
  | "craft"
  | "billing_injection"
  | "none"

export interface ClassifiedOpenIntent {
  intent: OpenIntent
  /** Slice hint for DM prompt injection. */
  promptHint?: string
}

export type ParsedPlocNew = {
  tag: "PLOC_NEW"
  name: string
  regionId: string
  kind: string
  atmosphereDay: string
  atmosphereNight: string
}

export type ParsedHome = {
  tag: "HOME"
  action: "buy" | "decor" | "invite"
  homeId: string
  detail: string
  costGp: number
}

export type ParsedFaction = {
  tag: "FACTION"
  action: "join" | "rank_up" | "leave"
  factionId: string
}

export type ParsedRelModel = {
  tag: "REL_MODEL"
  model: "exclusive" | "polyamorous"
  npcId?: string
}

export type ParsedBondVow = {
  tag: "BOND_VOW"
  npcId: string
  ceremonyStyle: string
}

export type ParsedJob = {
  tag: "JOB"
  action: "take" | "work" | "quit"
  jobId: string
  payGp: number
}

export type ParsedCraft = {
  tag: "CRAFT"
  name: string
  kind: string
  rarity: string
  bonusScope: string | null
  bonusNum: number
}

export type ParsedOpenWorldTag =
  | ParsedPlocNew
  | ParsedHome
  | ParsedFaction
  | ParsedRelModel
  | ParsedBondVow
  | ParsedJob
  | ParsedCraft

export interface PartnerBondSnapshot {
  npcId: string
  stage: string
  affection: number
  trust: number
  tension: number
  romanceable: boolean
}

export interface OpenWorldApplyContext {
  currentTurn: number
  clockDay: number
  goldGp: number
  currentLocationId: string
  /** Per-faction reputation (heroine). */
  reputation: Record<string, number>
  partners: PartnerBondSnapshot[]
  /** Quest / story flags that gate plot dungeons. */
  lockedLocationIds?: readonly string[]
}

export interface OpenWorldApplyResult {
  state: OpenWorldState
  goldDelta: number
  reputationDelta: Record<string, number>
  accepted: ParsedOpenWorldTag[]
  rejected: Array<{ tag: ParsedOpenWorldTag; reason: string }>
}