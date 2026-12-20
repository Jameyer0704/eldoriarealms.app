import "server-only"
import { addToStacks } from "@/lib/game/items/inventory"
import type { InventoryStackRow } from "@/lib/game/items/types"
import type { StoryMemory } from "@/lib/game/story-memory"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { applyAuthoredBoundary } from "./bond-stage-stub"
import { evaluateQuestTurn, type QuestTurnInput } from "./evaluate"
import { settleQuestTurnGrants } from "./reward-grants"
import { engineId, type QuestPack } from "./pack"
import { mergeQuestFlags, readQuestProgress } from "./progress"
import type { QuestProgress } from "./types"

export interface AuthoredTurn extends Omit<QuestTurnInput, "catalog" | "memory"> {
  memory: StoryMemory
  inventory?: InventoryStackRow[]
}

/** Journal-only saves predate the progress ledger. A recorded completion is already paid. */
function resumeQuests(memory: StoryMemory, pack: QuestPack) {
  const progress = new Map<string, QuestProgress>()
  for (const row of readQuestProgress(memory)) {
    const def = pack.defById(row.questId)
    const id = def?.id ?? row.questId
    if (progress.get(id)?.status === "complete") continue
    progress.set(
      id,
      def
        ? {
            ...row,
            questId: id,
            currentStepIds: row.currentStepIds.map(engineId),
            doneStepIds: row.doneStepIds.map(engineId),
            branchChoices: Object.fromEntries(
              Object.entries(row.branchChoices).map(([key, value]) => [engineId(key), value]),
            ),
          }
        : row,
    )
  }
  const quests = memory.quests.map((quest) => {
    const def = pack.defById(quest.id)
    if (!def) return quest
    if (quest.status === "complete" && !progress.has(def.id)) {
      progress.set(def.id, {
        questId: def.id,
        status: "complete",
        currentStepIds: [],
        doneStepIds: quest.objectives.filter((o) => o.done).map((o) => engineId(o.id)),
        branchChoices: {},
        updatedTurn: 0,
        completionCount: 1,
        lastCompletedTurn: 0,
      })
    }
    return { ...quest, id: def.id }
  })
  return { ...memory, quests, questProgress: [...progress.values()] }
}

/**
 * Calculate a candidate save and inventory together. The caller must commit both and
 * credit the non-item rewards atomically, keyed by campaign and completion grantKey.
 */
export function resolveAuthoredTurn(input: AuthoredTurn, pack: QuestPack) {
  const { memory, selection, inventory = [] } = input
  const questId = (raw: string) => pack.defById(raw)?.id ?? engineId(raw)
  const alive = (id: string) => !memory.world?.deadNpcIds.includes(id)
  const held = [
    ...input.storyItemIds,
    ...inventory.filter((s) => s.quantity > 0).map((s) => s.itemId),
  ]
  const result = evaluateQuestTurn({
    ...input,
    memory: resumeQuests(memory, pack),
    catalog: pack,
    locationId: engineId(input.locationId),
    regionId:
      input.regionId === "ashbound"
        ? "ashbound_marches"
        : input.regionId && engineId(input.regionId),
    roomId: engineId(input.roomId ?? memory.world?.currentRoomId ?? ""),
    gift: input.gift && {
      npcId: authoredNpcId(input.gift.npcId),
      itemId: pack.items.get(input.gift.itemId)?.id ?? input.gift.itemId,
    },
    timeOfDay: input.timeOfDay ?? memory.scene.timeOfDay,
    storyItemIds: held.map((key) => pack.items.get(key)?.id ?? key),
    presentNpcIds: input.presentNpcIds.map(authoredNpcId).filter(alive),
    interactedNpcId: input.interactedNpcId && authoredNpcId(input.interactedNpcId),
    selection: selection && {
      questId: questId(selection.questId),
      stepId: engineId(selection.stepId),
      decisionId: engineId(selection.decisionId),
      branch: selection.branch,
      npcId: selection.npcId && authoredNpcId(selection.npcId),
    },
    questTags: input.questTags.map((tag) => ({
      questId: questId(tag.questId),
      stepId: engineId(tag.stepId),
    })),
  })
  const { memoryPatch, decisions, notes } = result
  const settled = settleQuestTurnGrants(memory, result)
  const { completions, itemAwards } = settled
  let next: StoryMemory = {
    ...memory,
    ...memoryPatch,
    ...(settled.grantedQuestRewardKeys
      ? { grantedQuestRewardKeys: settled.grantedQuestRewardKeys }
      : {}),
    questFlags: mergeQuestFlags(memory, memoryPatch.questFlags),
  } as StoryMemory
  for (const decision of decisions) {
    if (decision.npcId) next = applyAuthoredBoundary(next, decision.npcId, decision.branch)
  }
  let stacks = inventory
  const itemGrants = itemAwards.map(({ itemId, grantKey }) => {
    const item = pack.items.get(itemId)
    if (!item) throw new Error("Unresolved quest award " + itemId)
    stacks = addToStacks(stacks, item.id, 1, (key) => pack.items.get(key))
    return { ...item, grantKey }
  })
  return {
    memory: next,
    inventory: stacks,
    itemGrants,
    completions,
    notes,
    decisions,
    choices: result.choices,
  }
}
