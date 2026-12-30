"use server"

import { db } from "@/lib/db/index"
import { players, gameEvents } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { shouldLevelUp } from "@/lib/game/progression"
import { saveProgression } from "@/lib/game/save-progression"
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
  const userId = await getUserId()
  const leveled = await db.transaction(async (tx) => {
    const [player] = await tx.select().from(players)
      .where(and(eq(players.session_id, session_id), eq(players.user_id, userId)))
      .for("update")
    if (!player) throw new Error("Player not found in this session")
    if (!shouldLevelUp(player.level, player.experience_points)) return false
    await saveProgression(tx, player, { xp: 0 })
    return true
  })
  if (leveled) revalidatePath(`/game/${session_id}`)
  return leveled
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

  const events = (await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(gameEvents.created_at)).filter((event) => event.event_type !== "moderation_report")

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
