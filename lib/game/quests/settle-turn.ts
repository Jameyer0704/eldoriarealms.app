import "server-only"
import type { InventoryStackRow } from "@/lib/game/items/types"
import type { StoryMemory } from "@/lib/game/story-memory"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { resolveAuthoredTurn, type AuthoredTurn } from "@/lib/game/quests/resolve"
import { readQuestFlags } from "@/lib/game/quests/progress"

export interface SettleAuthoredTurnInput {
  locationId: string
  turn: number
  presentNpcIds: string[]
  storyItemIds: string[]
  flags?: string[]
  questTags?: { questId: string; stepId: string }[]
  rumourTags?: string[]
  beatTags?: string[]
  inventory?: InventoryStackRow[]
  regionId?: string
  roomId?: string
  timeOfDay?: string
}

/** Settle authored quest progress and reward keys onto the existing save JSON. */
export function settleAuthoredTurnOnSave(memory: StoryMemory, input: SettleAuthoredTurnInput) {
  const pack = loadQuestPack()
  const turn: AuthoredTurn = {
    memory,
    locationId: input.locationId,
    turn: input.turn,
    presentNpcIds: input.presentNpcIds,
    storyItemIds: input.storyItemIds,
    flags: input.flags?.length ? input.flags : readQuestFlags(memory),
    questTags: input.questTags ?? [],
    rumourTags: input.rumourTags ?? [],
    beatTags: input.beatTags ?? [],
    inventory: input.inventory,
    regionId: input.regionId,
    roomId: input.roomId,
    timeOfDay: input.timeOfDay ?? memory.scene?.timeOfDay,
  }
  return resolveAuthoredTurn(turn, pack)
}
