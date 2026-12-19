/** Stub until Stream D merges `lib/game/bonds`. Delete this file and import from `@/lib/game/bonds`. */

import { storyItemById } from "@/lib/content/story-items"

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

export function applyBondEvent(input: {
  npcId: string
  kind: NpcEventKind | string
  meters: { affinity: number; trust: number; tension: number }
  stage: RomanceStage
  romanceable: boolean
  day: number
  lastGiftDay?: number
  giftsReceived: string[]
  giftItemId?: string
  affinityFromGifts: number
}): {
  meters: { affinity: number; trust: number; tension: number }
  applied: boolean
  ignoredReason?: string
  deltas: { affinity: number; trust: number; tension: number }
  lastGiftDay?: number
  giftsReceived: string[]
  affinityFromGifts: number
} {
  return {
    meters: input.meters,
    applied: false,
    deltas: { affinity: 0, trust: 0, tension: 0 },
    lastGiftDay: input.lastGiftDay,
    giftsReceived: input.giftsReceived,
    affinityFromGifts: input.affinityFromGifts,
  }
}

export function resolveGiftKind(
  npcId: string,
  itemId: string,
): "gift_loved" | "gift_liked" | "gift_disliked" | "gift_hated" | "gift_neutral" {
  const kind = storyItemById(itemId)?.reactions?.[npcId]?.kind
  if (kind === "gift_loved") return "gift_loved"
  if (kind === "gift_liked") return "gift_liked"
  if (kind === "gift_disliked") return "gift_disliked"
  if (kind === "gift_hated") return "gift_hated"
  if (kind) return "gift_liked"
  return "gift_neutral"
}