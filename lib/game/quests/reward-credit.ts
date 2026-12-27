import "server-only"
import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { getUserId } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { questDefById } from "@/lib/game/quests/authored"
import { loadQuestPack, type QuestPack } from "@/lib/game/quests/pack"
import { readQuestProgress } from "@/lib/game/quests/progress"
import {
  readGrantedQuestRewardKeys,
  recordGrantedQuestRewardKeys,
} from "@/lib/game/quests/reward-grants"
import { calculateQuestRewards } from "@/lib/game/quests/rewards"
import {
  QUEST_REWARD_LEDGER_KEY,
  questCompletionId,
  readQuestRewardLedger,
} from "@/lib/game/quests/credit-completion"
import type { QuestDef } from "@/lib/game/quests/types"

let cachedPack: QuestPack | undefined

function rewardQuestDef(questId: string): QuestDef | undefined {
  const authored = questDefById(questId)
  if (authored) return authored
  cachedPack ??= loadQuestPack()
  return cachedPack.defById(questId)
}

export interface QuestRewardGrantInput {
  sessionId: string
  questId: string
  stageId: string
  /** Ignored. Amounts always come from quest data. */
  xp?: unknown
  gold?: unknown
}

export interface QuestRewardPlanInput {
  memory: unknown
  questId: string
  stageId: string
  characterId: string
  clientXp?: unknown
  clientGold?: unknown
}

export type QuestRewardPlan =
  | {
      ok: true
      alreadyPaid: boolean
      completionId: string
      xp: number
      gold: number
      itemKeys: string[]
      memory: Record<string, unknown>
    }
  | { ok: false; error: string }

/** Completion id used as the idempotency key for one paid stage. */
export function questRewardCompletionId(input: {
  questId: string
  stageId: string
  characterId: string
}): string {
  return `${input.questId}:${input.stageId}:${input.characterId}`
}

function completingStageId(doneStepIds: string[]): string | undefined {
  return doneStepIds[doneStepIds.length - 1]
}

function rewardForStage(def: QuestDef, stageId: string, doneStepIds: string[], complete: boolean) {
  const rewards = calculateQuestRewards(def)
  const paysQuestReward = complete && completingStageId(doneStepIds) === stageId
  const step = def.steps.find((row) => row.id === stageId)
  const itemKeys = [
    ...(paysQuestReward ? (rewards.items ?? []) : []),
    ...(step?.grantItems ?? []),
  ]
  return {
    xp: paysQuestReward ? (rewards.xp ?? 0) : 0,
    gold: paysQuestReward ? (rewards.gold ?? 0) : 0,
    itemKeys: [...new Set(itemKeys)],
  }
}

/**
 * Plan one quest payout. Client amounts are ignored. The same completion id
 * cannot pay twice.
 */
export function planQuestRewardGrant(input: QuestRewardPlanInput): QuestRewardPlan {
  void input.clientXp
  void input.clientGold
  const def = rewardQuestDef(input.questId)
  if (!def) return { ok: false, error: "unknown_quest" }
  const progress = readQuestProgress(input.memory).find(
    (row) => row.questId === def.id || row.questId === input.questId,
  )
  if (!progress || !progress.doneStepIds.includes(input.stageId)) {
    return { ok: false, error: "stage_incomplete" }
  }
  if (
    completingStageId(progress.doneStepIds) === input.stageId &&
    progress.status !== "complete"
  ) {
    return { ok: false, error: "quest_incomplete" }
  }
  const completionId = questRewardCompletionId({
    questId: def.id,
    stageId: input.stageId,
    characterId: input.characterId,
  })
  const paid = readGrantedQuestRewardKeys(input.memory)
  const ledger = readQuestRewardLedger(input.memory)
  const stageNum =
    progress.completionCount && progress.completionCount > 0 ? progress.completionCount : 1
  const numericKey = questCompletionId(def.id, stageNum, input.characterId)
  const paysQuestReward =
    progress.status === "complete" && completingStageId(progress.doneStepIds) === input.stageId
  const computed = rewardForStage(
    def,
    input.stageId,
    progress.doneStepIds,
    progress.status === "complete",
  )
  if (
    paid.has(completionId) ||
    ledger[completionId] ||
    (paysQuestReward && (paid.has(numericKey) || ledger[numericKey]))
  ) {
    return {
      ok: true,
      alreadyPaid: true,
      completionId,
      xp: 0,
      gold: 0,
      itemKeys: [],
      memory:
        input.memory && typeof input.memory === "object"
          ? { ...(input.memory as Record<string, unknown>) }
          : {},
    }
  }
  const recordedKeys = paysQuestReward ? [completionId, numericKey] : [completionId]
  const nextMem = recordGrantedQuestRewardKeys(input.memory, recordedKeys)
  const mergedLedger = paysQuestReward
    ? {
        ...ledger,
        [numericKey]: {
          questId: def.id,
          stage: stageNum,
          characterId: input.characterId,
          xp: computed.xp,
          gold: computed.gold,
        },
      }
    : ledger
  return {
    ok: true,
    alreadyPaid: false,
    completionId,
    xp: computed.xp,
    gold: computed.gold,
    itemKeys: computed.itemKeys,
    memory: paysQuestReward ? { ...nextMem, [QUEST_REWARD_LEDGER_KEY]: mergedLedger } : nextMem,
  }
}

/**
 * Single quest reward caller. User and character come from the session.
 * Amounts come from quest data. Replay of the same completion pays nothing.
 *
 * #169 `saveProgression` adds XP without a completion key. This helper records
 * the key first, then credits the sheet, so a replay cannot pay twice.
 */
export async function grantQuestRewardFromSession(input: QuestRewardGrantInput) {
  const userId = await getUserId()
  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, input.sessionId))
      .for("update")
    const [player] = await tx
      .select()
      .from(players)
      .where(and(eq(players.session_id, input.sessionId), eq(players.user_id, userId)))
      .for("update")
    if (!session || !player) throw new Error("Player not found in this session")

    const plan = planQuestRewardGrant({
      memory: session.story_memory,
      questId: input.questId,
      stageId: input.stageId,
      characterId: player.id,
      clientXp: input.xp,
      clientGold: input.gold,
    })
    if (!plan.ok) throw new Error(plan.error)
    if (plan.alreadyPaid) {
      return {
        alreadyPaid: true,
        completionId: plan.completionId,
        xp: 0,
        gold: 0,
        itemKeys: [] as string[],
        characterId: player.id,
        userId,
      }
    }

    if (plan.xp > 0 || plan.gold > 0) {
      await tx
        .update(players)
        .set({
          experience_points: player.experience_points + plan.xp,
          gold: player.gold + plan.gold,
          updated_at: new Date(),
        })
        .where(eq(players.id, player.id))
    }
    await tx
      .update(gameSessions)
      .set({
        story_memory: plan.memory,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, input.sessionId))

    return {
      alreadyPaid: false,
      completionId: plan.completionId,
      xp: plan.xp,
      gold: plan.gold,
      itemKeys: plan.itemKeys,
      characterId: player.id,
      userId,
    }
  })
  revalidatePath(`/game/${input.sessionId}`)
  return result
}
