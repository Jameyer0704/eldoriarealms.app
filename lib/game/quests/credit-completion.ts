import { questDefById } from "@/lib/game/quests/authored"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { calculateQuestRewards } from "@/lib/game/quests/rewards"
import {
  readGrantedQuestRewardKeys,
  recordGrantedQuestRewardKeys,
} from "@/lib/game/quests/reward-grants"

export const QUEST_REWARD_LEDGER_KEY = "questRewardLedger"

export type QuestRewardLedgerEntry = {
  questId: string
  stage: number
  characterId: string
  xp: number
  gold: number
}

function asRecord(memory: unknown): Record<string, unknown> {
  if (memory && typeof memory === "object" && !Array.isArray(memory)) {
    return memory as Record<string, unknown>
  }
  return {}
}

export function questCompletionId(questId: string, stage: number, characterId: string): string {
  return `${questId}:${stage}:${characterId}`
}

export function readQuestRewardLedger(memory: unknown): Record<string, QuestRewardLedgerEntry> {
  const raw = asRecord(memory)[QUEST_REWARD_LEDGER_KEY]
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  const out: Record<string, QuestRewardLedgerEntry> = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue
    const row = value as Record<string, unknown>
    if (typeof row.questId !== "string" || typeof row.characterId !== "string") continue
    if (typeof row.stage !== "number" || typeof row.xp !== "number" || typeof row.gold !== "number") {
      continue
    }
    out[key] = {
      questId: row.questId,
      stage: row.stage,
      characterId: row.characterId,
      xp: row.xp,
      gold: row.gold,
    }
  }
  return out
}

export type QuestCompletionCreditPlan =
  | {
      ok: true
      alreadyPaid: boolean
      completionId: string
      xp: number
      gold: number
      nextMemory: Record<string, unknown>
    }
  | { ok: false; reason: "QUEST_NOT_FOUND" | "QUEST_NOT_COMPLETE" }

/**
 * Plan a one-time quest payout. Amounts always come from quest data.
 * Client-supplied xp, gold, and character ids are ignored.
 */
export function planQuestCompletionCredit(input: {
  memory: unknown
  questId: string
  characterId: string
}): QuestCompletionCreditPlan {
  const def = questDefById(input.questId)
  if (!def) return { ok: false, reason: "QUEST_NOT_FOUND" }

  const progress = readQuestProgress(input.memory).find((row) => row.questId === def.id)
  if (!progress || progress.status !== "complete") {
    return { ok: false, reason: "QUEST_NOT_COMPLETE" }
  }

  const stage = progress.completionCount && progress.completionCount > 0 ? progress.completionCount : 1
  const completionId = questCompletionId(def.id, stage, input.characterId)
  const rewards = calculateQuestRewards(def)
  const xp = rewards.xp ?? 0
  const gold = rewards.gold ?? 0
  const memory = asRecord(input.memory)
  const ledger = readQuestRewardLedger(memory)
  const grantedKeys = readGrantedQuestRewardKeys(memory)
  const finalStepId = progress.doneStepIds[progress.doneStepIds.length - 1]
  const stepKey = finalStepId ? `${def.id}:${finalStepId}:${input.characterId}` : null

  if (ledger[completionId] || grantedKeys.has(completionId) || (stepKey && grantedKeys.has(stepKey))) {
    return {
      ok: true,
      alreadyPaid: true,
      completionId,
      xp: 0,
      gold: 0,
      nextMemory: memory,
    }
  }

  const nextWithKeys = recordGrantedQuestRewardKeys(
    memory,
    stepKey ? [completionId, stepKey] : [completionId],
  )
  return {
    ok: true,
    alreadyPaid: false,
    completionId,
    xp,
    gold,
    nextMemory: {
      ...nextWithKeys,
      [QUEST_REWARD_LEDGER_KEY]: {
        ...ledger,
        [completionId]: {
          questId: def.id,
          stage,
          characterId: input.characterId,
          xp,
          gold,
        },
      },
    },
  }
}
