import { applyRumourQuestDiscovery } from "@/lib/game/quests/rumour-discovery"
import { buildPrerequisiteContext, questStartEligible } from "@/lib/game/quests/prerequisites"
import {
  markQuestExpired,
  onQuestCompleted,
  resetRepeatableProgress,
  shouldExpireInProgressDaily,
  shouldResetRepeatableQuest,
} from "@/lib/game/quests/repeatable"
import { calculateQuestRewards } from "@/lib/game/quests/rewards"
import type { QuestDef, QuestProgress } from "@/lib/game/quests/types"

export interface QuestCatalog {
  defs: QuestDef[]
  defById(id: string): QuestDef | undefined
}

/** Process rumour discovery, expiry and daily resets before checking this turn's actions. */
export function maintainQuestLibrary(
  memory: unknown,
  progress: QuestProgress[],
  catalog: QuestCatalog,
  turn: number,
): QuestProgress[] {
  const byId = new Map<string, QuestProgress>()
  for (const row of applyRumourQuestDiscovery(memory, turn, progress)) {
    byId.set(row.questId, row)
  }
  for (const row of progress) {
    byId.set(row.questId, row)
  }
  const next = [...byId.values()]
  const patched: QuestProgress[] = []
  for (const row of next) {
    const def = catalog.defById(row.questId)
    if (!def) {
      patched.push(row)
      continue
    }
    if (shouldExpireInProgressDaily(def, row, memory)) {
      patched.push(markQuestExpired(row, turn))
      continue
    }
    if (
      turn > (row.lastCompletedTurn ?? row.updatedTurn) &&
      shouldResetRepeatableQuest(def, row, undefined, memory)
    ) {
      patched.push(resetRepeatableProgress(def, row, turn))
      continue
    }
    patched.push(row)
  }
  return patched
}

export function finalizeQuestCompletion(
  def: QuestDef,
  progress: QuestProgress,
  turn: number,
  memory?: unknown,
): { progress: QuestProgress; rewards: ReturnType<typeof calculateQuestRewards> | null } {
  if (
    progress.questId !== def.id ||
    progress.status !== "complete" ||
    progress.lastCompletedTurn != null
  ) {
    return { progress, rewards: null }
  }
  const rewards = calculateQuestRewards(def)
  for (const step of def.steps) {
    const key = progress.branchChoices[step.id]
    const reward = step.choices?.find((c) => c.branch === key)?.reward
    if (!reward) continue
    if (reward.items) rewards.items = reward.items
    if (reward.bond?.length) rewards.bond = [...(rewards.bond ?? []), ...reward.bond]
    if (reward.flags?.length) rewards.flags = [...(rewards.flags ?? []), ...reward.flags]
    if (reward.unlocks?.length) rewards.unlocks = [...(rewards.unlocks ?? []), ...reward.unlocks]
    if (reward.factionRep?.length)
      rewards.factionRep = [...(rewards.factionRep ?? []), ...reward.factionRep]
  }
  if (
    def.romanceNpcId &&
    Object.values(progress.branchChoices).some((key) => key === "not_yet" || key === "friendship")
  ) {
    rewards.bond = rewards.bond?.filter((event) => event.npcId !== def.romanceNpcId)
  }
  return {
    rewards,
    progress: onQuestCompleted(progress, def, turn, undefined, memory),
  }
}

export function filterStartableQuests(
  memory: unknown,
  defs: QuestDef[],
  baseEligible: (def: QuestDef) => boolean,
): QuestDef[] {
  const ctx = buildPrerequisiteContext(memory)
  return defs.filter((def) => questStartEligible(def, ctx, baseEligible(def)))
}
