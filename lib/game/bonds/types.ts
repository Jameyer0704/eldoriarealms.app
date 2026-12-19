export type Meter = number

export type RomanceStage =
  | "stranger"
  | "acquaintance"
  | "friend"
  | "spark"
  | "confidant"
  | "beloved"

export type NpcEventKind =
  | "kindness"
  | "flirt"
  | "shared_moment"
  | "gift_loved"
  | "gift_liked"
  | "gift_disliked"
  | "gift_hated"
  | "promise_kept"
  | "promise_broken"
  | "helped_goal"
  | "defended"
  | "confided"
  | "kept_secret"
  | "lied"
  | "betrayed"
  | "ignored"
  | "insulted"
  | "boundary_crossed"
  | "rival_attention"
  | "apology"

export interface BondMeters {
  affinity: number
  trust: number
  tension: number
}

export interface ApplyBondEventInput {
  npcId: string
  kind: NpcEventKind | string
  meters: BondMeters
  stage: RomanceStage
  romanceable: boolean
  /** In-game day index from the world clock. Stub callers may pass 1. */
  day: number
  lastGiftDay?: number
  giftsReceived: string[]
  giftItemId?: string
  /** Sum of affinity already gained from gifts this arc. */
  affinityFromGifts: number
}

export interface ApplyBondEventResult {
  meters: BondMeters
  applied: boolean
  ignoredReason?:
    | "unknown_kind"
    | "gift_already_counted_today"
    | "gift_affinity_cap"
    | "flirt_unreceptive"
  deltas: { affinity: number; trust: number; tension: number }
  lastGiftDay?: number
  giftsReceived: string[]
  affinityFromGifts: number
}

export interface NpcMemoryEntry {
  id: string
  turn: number
  npcId: string
  kind: NpcEventKind | "choice" | "gift"
  text: string
  weight: 1 | 2 | 3
}

export interface NpcBondFields {
  stage?: RomanceStage
  stageTurn?: number
  lastGiftTurn?: number
  lastGiftDay?: number
  giftsReceived?: string[]
  memory?: NpcMemoryEntry[]
  milestoneScenesSeen?: string[]
  romanceDeclined?: boolean
  metTurns?: number
  affinityFromGifts?: number
}

export interface ParsedBondTag {
  npcId: string
  kind: string
}