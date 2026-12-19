import { applyRumourQuestDiscovery } from "@/lib/game/quests/rumour-discovery"
import {
  buildPrerequisiteContext,
  questStartEligible,
} from "@/lib/game/quests/prerequisites"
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

/** Post-turn maintenance: rumour discovery, expiry, and repeatable resets. */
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
    if (shouldResetRepeatableQuest(def, row)) {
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
): { progress: QuestProgress; rewards: ReturnType<typeof calculateQuestRewards> } {
  const rewards = calculateQuestRewards(def)
  return {
    rewards,
    progress: onQuestCompleted(progress, def, turn),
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