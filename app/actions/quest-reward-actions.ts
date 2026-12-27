"use server"

import { and, eq } from "drizzle-orm"
import { requirePlayUser } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { planQuestCompletionCredit } from "@/lib/game/quests/credit-completion"

export type QuestCompletionCreditInput = {
  questId: string
  /** Ignored. The server computes XP from quest data. */
  xp?: number
  /** Ignored. The server computes gold from quest data. */
  gold?: number
  /** Ignored. The server credits the signed-in session character. */
  characterId?: string
}

export type QuestCompletionCreditResult = {
  credited: boolean
  completionId: string
  xp: number
  gold: number
}

/**
 * Credit one completed quest to the signed-in session character.
 * Replay, double-click, and concurrent calls share a story_memory ledger
 * keyed by quest id + completion stage + character id.
 */
export async function creditQuestCompletionRewards(
  sessionId: string,
  input: QuestCompletionCreditInput,
): Promise<QuestCompletionCreditResult> {
  const { id: userId } = await requirePlayUser()

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) throw new Error("SESSION_NOT_FOUND")

    const [player] = await tx
      .select()
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
      .for("update")
    if (!player) throw new Error("Player not found in this session")

    const plan = planQuestCompletionCredit({
      memory: session.story_memory ?? {},
      questId: input.questId,
      characterId: player.id,
    })
    if (!plan.ok) throw new Error(plan.reason)

    if (plan.alreadyPaid) {
      return { credited: false, completionId: plan.completionId, xp: 0, gold: 0 }
    }

    await tx
      .update(players)
      .set({
        experience_points: player.experience_points + plan.xp,
        gold: player.gold + plan.gold,
        updated_at: new Date(),
      })
      .where(eq(players.id, player.id))

    await tx
      .update(gameSessions)
      .set({
        story_memory: plan.nextMemory,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))

    return {
      credited: true,
      completionId: plan.completionId,
      xp: plan.xp,
      gold: plan.gold,
    }
  })
}
