import type { NpcEventKind } from "@/lib/game/bonds/types"
import { castLeadById } from "@/lib/world/cast/leads"
import type { GiftTasteLists } from "@/lib/world/cast/types"

export function resolveCastLeadGiftKind(npcId: string, itemId: string): NpcEventKind {
  const lead = castLeadById(npcId)
  if (!lead) return "gift_liked"
  const { giftTaste } = lead
  if (giftTaste.loved.includes(itemId)) return "gift_loved"
  if (giftTaste.liked.includes(itemId)) return "gift_liked"
  if (giftTaste.hated.includes(itemId)) return "gift_hated"
  if (giftTaste.disliked.includes(itemId)) return "gift_disliked"
  return "gift_liked"
}

export function giftTasteForLead(npcId: string): GiftTasteLists | null {
  return castLeadById(npcId)?.giftTaste ?? null
}