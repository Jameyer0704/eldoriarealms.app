import type { QuestDef, QuestProgress } from "@/lib/game/quests/types"
import { readQuestProgress, readTrackedQuestId, setTrackedQuestId, writeQuestProgress } from "@/lib/game/quests/progress"

/**
 * Codex items stream: quests only name item keys. Inventory grant stays in lib/game/items.
 */
export interface QuestItemRewardHook {
  rewardItemKeys(def: QuestDef): string[]
}

/**
 * Codex save/load stream: persist quest progress + pin without owning the save pipeline.
 */
export interface QuestSaveSlice {
  trackedQuestId?: string
  questProgress: QuestProgress[]
}

export interface QuestSaveHook {
  read(memory: unknown): QuestSaveSlice
  write(memory: unknown, slice: QuestSaveSlice): Record<string, unknown>
}

/**
 * Codex combat stream: mark a defeat target. Quest stages complete on `defeat` or `defeated_<id>`.
 */
export interface QuestCombatHook {
  defeatFlag(targetId: string): string
  recordDefeat(memory: unknown, targetId: string): Record<string, unknown>
}

export const QUEST_ITEM_HOOK: QuestItemRewardHook = {
  rewardItemKeys(def) {
    const keys = new Set(def.rewards.items ?? [])
    for (const step of def.steps) {
      for (const itemId of step.grantItems ?? []) keys.add(itemId)
      for (const choice of step.choices ?? []) {
        for (const itemId of choice.grantItems ?? []) keys.add(itemId)
        for (const itemId of choice.reward?.items ?? []) keys.add(itemId)
      }
    }
    return [...keys]
  },
}

export const QUEST_SAVE_HOOK: QuestSaveHook = {
  read(memory) {
    return {
      trackedQuestId: readTrackedQuestId(memory),
      questProgress: readQuestProgress(memory),
    }
  },
  write(memory, slice) {
    const withProgress = writeQuestProgress(memory, slice.questProgress)
    return setTrackedQuestId(withProgress, slice.trackedQuestId ?? null)
  },
}

export const QUEST_COMBAT_HOOK: QuestCombatHook = {
  defeatFlag(targetId) {
    return `defeated_${targetId}`
  },
  recordDefeat(memory, targetId) {
    const base = memory && typeof memory === "object" ? { ...(memory as Record<string, unknown>) } : {}
    const flag = this.defeatFlag(targetId)
    const raw = base.questFlags
    const flags = Array.isArray(raw)
      ? [...new Set([...raw.filter((f): f is string => typeof f === "string"), flag])]
      : { ...(raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}), [flag]: true }
    const defeated = Array.isArray(base.defeatedTargetIds)
      ? [...new Set([...base.defeatedTargetIds.filter((id): id is string => typeof id === "string"), targetId])]
      : [targetId]
    return { ...base, questFlags: flags, defeatedTargetIds: defeated }
  },
}
