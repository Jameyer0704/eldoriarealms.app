"use server"

import { db } from "@/lib/db/index"
import { players, gameEvents } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { rollHitPointIncrease, shouldLevelUp } from "@/lib/game/progression"
import { eq, and } from "drizzle-orm"

async function requireSessionPlayer(session_id: string) {
  const userId = await getUserId()
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))

  if (!player) {
    throw new Error("Player not found in this session")
  }

  return player
}

export async function checkAndLevelUp(session_id: string): Promise<boolean> {
  const player = await requireSessionPlayer(session_id)

  if (shouldLevelUp(player.level, player.experience_points)) {
    const newLevel = player.level + 1
    const hpIncrease = rollHitPointIncrease(player.constitution)
    const newMaxHp = player.max_hit_points + hpIncrease

    await db.update(players)
      .set({
        level: newLevel,
        max_hit_points: newMaxHp,
        hit_points: player.hit_points + hpIncrease,
      })
      .where(eq(players.id, player.id))

    await db.insert(gameEvents).values({
      session_id: player.session_id,
      event_type: "system",
      message: `${player.character_name} has reached Level ${newLevel}! Max HP increased by ${hpIncrease} to ${newMaxHp}.`,
    })

    revalidatePath(`/game/${session_id}`)
    return true
  }

  return false
}

export async function healPlayer(session_id: string, amount: number): Promise<void> {
  const player = await requireSessionPlayer(session_id)
  const newHp = Math.min(player.hit_points + amount, player.max_hit_points)

  await db.update(players)
    .set({ hit_points: newHp })
    .where(eq(players.id, player.id))

  revalidatePath(`/game/${session_id}`)
}

export async function updateStoryProgress(
  session_id: string,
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
  await requireSessionPlayer(session_id)
  // Story progress tracking not yet implemented
  revalidatePath(`/game/${session_id}`)
}

export async function getStoryProgress(session_id: string) {
  await requireSessionPlayer(session_id)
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

export async function saveGameState(session_id: string): Promise<void> {
  await requireSessionPlayer(session_id)
  // Game state is auto-saved via database
}

export async function restoreGameState(session_id: string) {
  await requireSessionPlayer(session_id)

  const allPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))

  const events = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(gameEvents.created_at)

  return {
    session: { id: session_id },
    players: allPlayers,
    progress: { chapter: 1 },
    events,
  }
}

export async function finishGame(session_id: string): Promise<void> {
  await requireSessionPlayer(session_id)

  await db.insert(gameEvents).values({
    session_id,
    event_type: "system",
    message: "The adventure has concluded! Your party has reached the end of their journey.",
  })

  revalidatePath(`/game/${session_id}`)
}
