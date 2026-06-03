"use server"

import { db } from "@/lib/db/index"
import { players, gameEvents } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { rollHitPointIncrease, shouldLevelUp } from "@/lib/game/progression"
import { eq, and } from "drizzle-orm"

async function requireSessionPlayer(sessionId: string) {
  const userId = await getUserId()
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.sessionId, sessionId),
      eq(players.userId, userId)
    ))
  
  if (!player) {
    throw new Error("Player not found in this session")
  }
  
  return {
    ...player,
    session_id: player.sessionId,
    character_name: player.characterName,
    experience_points: player.experience,
    hit_points: player.hitPoints,
    max_hit_points: player.maxHitPoints,
  }
}

export async function checkAndLevelUp(sessionId: string): Promise<boolean> {
  const player = await requireSessionPlayer(sessionId)

  if (shouldLevelUp(player.level, player.experience_points)) {
    const newLevel = player.level + 1
    const hpIncrease = rollHitPointIncrease(player.constitution)
    const newMaxHp = player.max_hit_points + hpIncrease

    await db.update(players)
      .set({
        level: newLevel,
        maxHitPoints: newMaxHp,
        hitPoints: player.hitPoints + hpIncrease,
      })
      .where(eq(players.id, player.id))

    await db.insert(gameEvents).values({
      sessionId: player.session_id,
      userId: player.userId,
      eventType: "system",
      message: `${player.character_name} has reached Level ${newLevel}! Max HP increased by ${hpIncrease} to ${newMaxHp}.`,
    })

    revalidatePath(`/game/${sessionId}`)
    return true
  }

  return false
}

export async function healPlayer(sessionId: string, amount: number): Promise<void> {
  const player = await requireSessionPlayer(sessionId)
  const newHp = Math.min(player.hitPoints + amount, player.maxHitPoints)

  await db.update(players)
    .set({ hitPoints: newHp })
    .where(eq(players.id, player.id))

  revalidatePath(`/game/${sessionId}`)
}

export async function updateStoryProgress(
  sessionId: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _updates: {
    chapter?: number
    location?: string
    questCompleted?: string
    monsterDefeated?: string
    bossDefeated?: boolean
    storyContext?: string
  },
): Promise<void> {
  await requireSessionPlayer(sessionId)
  // Story progress tracking not yet implemented
  revalidatePath(`/game/${sessionId}`)
}

export async function getStoryProgress(sessionId: string) {
  await requireSessionPlayer(sessionId)
  // Return placeholder progress
  return {
    chapter: 1,
    location: "Starting Village",
    quests_completed: [],
    monsters_defeated: [],
    boss_defeated: false,
    story_context: "Your adventure begins...",
  }
}

export async function saveGameState(sessionId: string): Promise<void> {
  await requireSessionPlayer(sessionId)
  // Game state is auto-saved via database
}

export async function restoreGameState(sessionId: string) {
  const player = await requireSessionPlayer(sessionId)
  
  const allPlayers = await db.select().from(players)
    .where(eq(players.sessionId, sessionId))
  
  const events = await db.select().from(gameEvents)
    .where(eq(gameEvents.sessionId, sessionId))
    .orderBy(gameEvents.createdAt)

  return {
    session: { id: sessionId },
    players: allPlayers,
    progress: { chapter: 1 },
    events,
  }
}

export async function finishGame(sessionId: string): Promise<void> {
  const player = await requireSessionPlayer(sessionId)
  
  // Update session status would go here if we had a status field in the schema
  
  await db.insert(gameEvents).values({
    sessionId,
    userId: player.userId,
    eventType: "system",
    message: "The adventure has concluded! Your party has reached the end of their journey.",
  })

  revalidatePath(`/game/${sessionId}`)
}
