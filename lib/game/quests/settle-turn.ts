import "server-only"
import type { InventoryStackRow } from "@/lib/game/items/types"
import type { StoryMemory } from "@/lib/game/story-memory"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { resolveAuthoredTurn, type AuthoredTurn } from "@/lib/game/quests/resolve"
import { isKnownOfferLocation } from "@/lib/game/quests/evaluate"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { parseExploreState } from "@/lib/game/explore/parse-state"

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
  lastChoiceText?: string
  dice?: { skill: string; dc: number; success: boolean }
  interactedNpcId?: string
  selection?: {
    questId: string
    stepId: string
    decisionId: string
    branch: string
    npcId?: string
  }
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

/** Server-built roll results look like `[DICE ROLL RESULT] Perception Check: d20, total 15 vs DC 13. SUCCESS`. */
export function diceFromRollResult(
  action: string | undefined,
): { skill: string; dc: number; success: boolean } | undefined {
  if (!action) return undefined
  const match = action.match(
    /^\[DICE ROLL RESULT\]\s*(.+?):\s*[^,]+,\s*total\s+\d+\s+vs DC\s+(\d+)\.\s*(SUCCESS|FAILURE)\b/i,
  )
  if (!match) return undefined
  const skill = match[1].replace(/\s+check$/i, "").trim()
  const dc = Number(match[2])
  if (!skill || !Number.isFinite(dc)) return undefined
  return { skill, dc, success: match[3].toUpperCase() === "SUCCESS" }
}

function normalizeChoiceText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/^(?:risk|heart|wit)\s*:\s*/i, "")
}

function selectionFromChoiceText(
  memory: StoryMemory,
  text: string | undefined,
): SettleAuthoredTurnInput["selection"] {
  const choice = text ? normalizeChoiceText(text) : ""
  if (!choice) return undefined
  const pack = loadQuestPack()
  const progress = readQuestProgress(memory)
  const matches: NonNullable<SettleAuthoredTurnInput["selection"]>[] = []
  for (const row of progress) {
    if (row.status !== "active") continue
    const def = pack.defById(row.questId)
    if (!def) continue
    for (const stepId of row.currentStepIds) {
      const step = def.steps.find((candidate) => candidate.id === stepId)
      if (!step || step.completeWhen.type !== "choice" || !step.choices) continue
      for (const option of step.choices) {
        if (normalizeChoiceText(option.text) !== choice && option.branch !== choice) continue
        matches.push({
          questId: def.id,
          stepId: step.id,
          decisionId: step.completeWhen.decisionId,
          branch: option.branch,
        })
      }
    }
  }
  return matches.length === 1 ? matches[0] : undefined
}

function lootItemIds(memory: StoryMemory): string[] {
  const taken = parseExploreState((memory as unknown as Record<string, unknown>).explore).takenLoot
  if (!taken.length) return []
  const locationId = memory.world?.currentLocationId || memory.scene?.where || "loc_harbor_docks"
  const scene = getExploreSceneByLocationId(locationId)
  const ids: string[] = []
  for (const hotspotId of taken) {
    const hotspot = scene?.hotspots.find((row) => row.id === hotspotId)
    if (hotspot?.refId) ids.push(hotspot.refId)
    for (const drop of hotspot?.loot ?? []) ids.push(drop.itemId)
    if (hotspotId.startsWith("hs-")) ids.push(`i-${hotspotId.slice(3)}`)
  }
  return ids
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
  const storyItemIds = [...new Set([...input.storyItemIds, ...lootItemIds(memory)])]
  const turn: AuthoredTurn = {
    memory,
    locationId: settleLocationId(memory, input.locationId),
    turn: input.turn,
    presentNpcIds: input.presentNpcIds,
    storyItemIds,
    flags: input.flags?.length ? input.flags : readQuestFlags(memory),
    questTags: input.questTags ?? [],
    rumourTags: input.rumourTags ?? [],
    beatTags: input.beatTags ?? [],
    inventory: input.inventory,
    regionId: input.regionId,
    roomId: input.roomId,
    timeOfDay: input.timeOfDay ?? memory.scene?.timeOfDay,
    lastChoiceText: input.lastChoiceText,
    dice: input.dice ?? diceFromRollResult(input.lastChoiceText),
    interactedNpcId: input.interactedNpcId,
    selection: input.selection ?? selectionFromChoiceText(memory, input.lastChoiceText),
  }
  if (turn.locationId !== input.locationId) {
    const world = memory.world?.currentLocationId
    const savedSpecific =
      isKnownOfferLocation(memory.scene?.where, false) || isKnownOfferLocation(world, false)
    if (!savedSpecific) turn.questLocationFallback = true
  }
  const settled = resolveAuthoredTurn(turn, pack)
  return {
    ...settled,
    memory: settleHollowCrownObjectives(settled.memory),
  }
}
