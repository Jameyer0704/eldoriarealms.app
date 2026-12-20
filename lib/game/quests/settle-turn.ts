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

function settleLocationId(memory: StoryMemory, locationId: string): string {
  const where = memory.scene?.where ?? ""
  const rivervaleStart = memory.quests?.some((quest) => quest.id === "main_hollow_crown")
  const harborFallback =
    !locationId || locationId === "loc_harbor_docks" || locationId === "loc-harbor-docks"
  if (rivervaleStart && /rivervale/i.test(where) && harborFallback) {
    return "loc_rivervale_quays"
  }
  return locationId
}

function personTrusted(person: {
  trust?: number
  affection?: number
  spokeRecently?: boolean
  recruited?: boolean
}): boolean {
  const trust = person.trust ?? 0
  const affection = person.affection ?? 0
  if (person.recruited) return true
  if (trust >= 3 || affection >= 3) return true
  return Boolean(person.spokeRecently && (trust >= 2 || affection >= 2))
}

/** Advance the seeded Rivervale main quest from facts and trust already on the save. */
export function settleHollowCrownObjectives(memory: StoryMemory): StoryMemory {
  const facts = [...(memory.facts ?? []), ...(memory.secrets ?? [])].join(" ").toLowerCase()
  const learnedWhyNamesVanish =
    /names?/.test(facts) && /(vanish|fad|forget|eras|hollow crown)/.test(facts)
  const earnedTrust = [...(memory.npcs ?? []), ...(memory.companions ?? [])].some(personTrusted)
  const quests = (memory.quests ?? []).map((quest) => {
    if (quest.id !== "main_hollow_crown" || quest.status !== "active") return quest
    const objectives = quest.objectives.map((objective) => {
      if (objective.done) return objective
      if (objective.id === "arrive" && learnedWhyNamesVanish) return { ...objective, done: true }
      if (objective.id === "ally" && earnedTrust) return { ...objective, done: true }
      return objective
    })
    return { ...quest, objectives }
  })
  return { ...memory, quests }
}

/** Settle authored quest progress and reward keys onto the existing save JSON. */
export function settleAuthoredTurnOnSave(memory: StoryMemory, input: SettleAuthoredTurnInput) {
  const pack = loadQuestPack()
  const turn: AuthoredTurn = {
    memory,
    locationId: settleLocationId(memory, input.locationId),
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
  const settled = resolveAuthoredTurn(turn, pack)
  return {
    ...settled,
    memory: settleHollowCrownObjectives(settled.memory),
  }
}
