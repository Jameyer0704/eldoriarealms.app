import type { RomanceStage } from "@/lib/game/bonds/types"
import type { TimeOfDay } from "@/lib/game/world-clock"

export type CastGender = "woman" | "man" | "nonbinary"

/** Legacy registry row used by story-memory, bonds, and content adapters. */
export interface CastNpcDefinition {
  id: string
  name: string
  role: string
  voice: string
  traits: string[]
  want: string
  secret: string
  gender: "woman" | "man" | "enby"
  romanceable: boolean
  region: string
  faction?: string
  age?: number
  archetype?: string
  flaw?: string
  tells?: string[]
  likes?: string[]
  dislikes?: string[]
  giftTaste?: {
    loved: string[]
    liked: string[]
    disliked: string[]
    hated: string[]
  }
}

export type GiftTasteLists = {
  loved: string[]
  liked: string[]
  disliked: string[]
  hated: string[]
}

export type CastScheduleEntry = {
  /** Human-readable bands from cast-roster (e.g. "dawn–dusk"). */
  bands: string
  locationId: string
  requiresMinStage?: RomanceStage
  note?: string
}

export type RomanceArcStep = {
  step: 1 | 2 | 3 | 4 | 5
  summary: string
  stageHint?: RomanceStage
  dc?: number
  skill?: string
}

export type MatureBeatMeta = {
  steamy: string
  explicitStage: "confidant" | "beloved"
  explicit: string
}

/** Hand-crafted romance lead (`cast-roster.md`). */
export interface CastLeadProfile {
  id: string
  name: string
  age: number
  gender: CastGender
  pronouns: string
  species: string
  region: string
  archetype: string
  role: string
  look: string
  voice: string
  personality: string
  want: string
  flaw?: string
  secret?: string
  traits: string[]
  romanceable: true
  giftTaste: GiftTasteLists
  schedule: CastScheduleEntry[]
  romanceArc: {
    title: string
    steps: RomanceArcStep[]
    matureBeats: MatureBeatMeta
  }
  /** Stages that receive authored milestone scene hooks (world-systems §1). */
  milestoneStages: RomanceStage[]
  moonpetalGroveEligible?: boolean
}

export const ROMANCE_STAGE_ORDER: RomanceStage[] = [
  "stranger",
  "acquaintance",
  "friend",
  "spark",
  "confidant",
  "beloved",
]

export const CAST_TIME_BANDS: TimeOfDay[] = [
  "dawn",
  "morning",
  "afternoon",
  "dusk",
  "night",
]