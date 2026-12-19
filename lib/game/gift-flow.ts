import { applyBondEvent, resolveGiftKind, type RomanceStage } from "@/lib/game/bonds-stub"
import { storyItemById, type StoryItem } from "@/lib/content/story-items"
import { presentNpcIds, formatPresenceLine } from "@/lib/game/location-presence"
import type { LocationId } from "@/lib/game/locations"
import { npcDisplayName } from "@/lib/game/locations"
import { readWorldClock } from "@/lib/game/world-clock"

export const NO_ONE_TO_GIFT = "No one here to give it to."

export interface GiftRecipient {
  npcId: string
  name: string
  stage: RomanceStage
}

export interface GiftPlan {
  item: StoryItem
  recipients: GiftRecipient[]
  emptyMessage?: string
  pickerTitle: string
}

export interface BondMeters {
  affinity: number
  trust: number
  tension: number
}

export interface GiftBondInput {
  npcId: string
  meters: BondMeters
  stage: RomanceStage
  romanceable: boolean
  lastGiftDay?: number
  giftsReceived: string[]
  affinityFromGifts: number
}

export interface GiftApplyResult {
  reactionText?: string
  bondKind: string
  bondResult: ReturnType<typeof applyBondEvent>
}

export function planGift(input: {
  itemId: string
  locationId: LocationId
  memory: Record<string, unknown> | null | undefined
  bondStages?: Record<string, RomanceStage>
}): GiftPlan | { error: string } {
  const item = storyItemById(input.itemId)
  if (!item) return { error: "Unknown item." }
  if (!item.giftable) return { error: "This item is not a gift." }
  const clock = readWorldClock(input.memory)
  const npcIds = presentNpcIds(input.locationId, clock.time, input.memory, input.bondStages)
  if (!npcIds.length) {
    return {
      item,
      recipients: [],
      emptyMessage: NO_ONE_TO_GIFT,
      pickerTitle: `Give ${item.name} to…`,
    }
  }
  const recipients = npcIds.map((npcId) => ({
    npcId,
    name: npcDisplayName(npcId),
    stage: input.bondStages?.[npcId] ?? "stranger",
  }))
  return {
    item,
    recipients,
    pickerTitle: `Give ${item.name} to…`,
  }
}

export function applyGiftToNpc(input: {
  itemId: string
  npcId: string
  memory: Record<string, unknown> | null | undefined
  bond: GiftBondInput
}): GiftApplyResult {
  const item = storyItemById(input.itemId)
  if (!item) throw new Error("Unknown story item")
  const day = readWorldClock(input.memory).day
  const bondKind = resolveGiftKind(input.npcId, input.itemId)
  const reactionText = item.reactions?.[input.npcId]?.text
  const bondResult = applyBondEvent({
    npcId: input.npcId,
    kind: bondKind === "gift_neutral" ? "gift_liked" : bondKind,
    meters: input.bond.meters,
    stage: input.bond.stage,
    romanceable: input.bond.romanceable,
    day,
    lastGiftDay: input.bond.lastGiftDay,
    giftsReceived: input.bond.giftsReceived,
    giftItemId: input.itemId,
    affinityFromGifts: input.bond.affinityFromGifts,
  })
  return { reactionText, bondKind, bondResult }
}

export function presenceLineForGift(
  locationId: LocationId,
  memory: Record<string, unknown> | null | undefined,
  bondStages?: Record<string, RomanceStage>,
): string {
  const clock = readWorldClock(memory)
  const ids = presentNpcIds(locationId, clock.time, memory, bondStages)
  return formatPresenceLine(ids)
}