"use server"

import { sql } from "@/lib/db"
import { revalidatePath } from "next/cache"

export async function checkAndLevelUp(playerId: string): Promise<boolean> {
  const [player] = await sql`SELECT * FROM players WHERE id = ${playerId}`

  const xpNeeded = player.level * 1000

  if (player.experience_points >= xpNeeded && player.level < 20) {
    const newLevel = player.level + 1
    const constitutionModifier = Math.floor((player.constitution - 10) / 2)
    const hpIncrease = Math.floor(Math.random() * 10) + 1 + constitutionModifier
    const newMaxHp = player.max_hit_points + hpIncrease

    await sql`
      UPDATE players
      SET 
        level = ${newLevel}, 
        max_hit_points = ${newMaxHp}, 
        hit_points = hit_points + ${hpIncrease}
      WHERE id = ${playerId}
    `

    await sql`
      INSERT INTO game_events (session_id, event_type, message)
      VALUES (
        ${player.session_id}, 
        'system', 
        ${`${player.character_name} has reached Level ${newLevel}! Max HP increased by ${hpIncrease} to ${newMaxHp}.`}
      )
    `

    revalidatePath(`/game/${player.session_id}`)
    return true
  }

  return false
}

export async function healPlayer(playerId: string, amount: number): Promise<void> {
  const [player] = await sql`SELECT * FROM players WHERE id = ${playerId}`

  const newHp = Math.min(player.hit_points + amount, player.max_hit_points)

  await sql`
    UPDATE players
    SET hit_points = ${newHp}
    WHERE id = ${playerId}
  `

  revalidatePath(`/game/${player.session_id}`)
}

export async function updateStoryProgress(
  sessionId: string,
  updates: {
    chapter?: number
    location?: string
    questCompleted?: string
    monsterDefeated?: string
    bossDefeated?: boolean
    storyContext?: string
  },
): Promise<void> {
  const [current] = await sql`SELECT * FROM story_progress WHERE session_id = ${sessionId}`

  if (!current) return

  const chapter = updates.chapter ?? current.chapter
  const location = updates.location ?? current.location
  const storyContext = updates.storyContext ?? current.story_context
  const bossDefeated = updates.bossDefeated ?? current.boss_defeated

  let questsCompleted = current.quests_completed || []
  if (updates.questCompleted) {
    questsCompleted = [...questsCompleted, updates.questCompleted]
  }

  let monstersDefeated = current.monsters_defeated || []
  if (updates.monsterDefeated) {
    monstersDefeated = [...monstersDefeated, updates.monsterDefeated]
  }

  await sql`
    UPDATE story_progress
    SET 
      chapter = ${chapter},
      location = ${location},
      quests_completed = ${questsCompleted},
      monsters_defeated = ${monstersDefeated},
      boss_defeated = ${bossDefeated},
      story_context = ${storyContext},
      updated_at = CURRENT_TIMESTAMP
    WHERE session_id = ${sessionId}
  `

  revalidatePath(`/game/${sessionId}`)
}

export async function getStoryProgress(sessionId: string) {
  const [progress] = await sql`
    SELECT * FROM story_progress WHERE session_id = ${sessionId}
  `

  return progress
}

export async function saveGameState(sessionId: string): Promise<void> {
  await sql`
    UPDATE game_sessions
    SET updated_at = CURRENT_TIMESTAMP
    WHERE id = ${sessionId}
  `
}

export async function restoreGameState(sessionId: string) {
  const session = await sql`SELECT * FROM game_sessions WHERE id = ${sessionId}`
  const players = await sql`SELECT * FROM players WHERE session_id = ${sessionId}`
  const progress = await sql`SELECT * FROM story_progress WHERE session_id = ${sessionId}`
  const events = await sql`SELECT * FROM game_events WHERE session_id = ${sessionId} ORDER BY created_at ASC`

  return {
    session: session[0],
    players,
    progress: progress[0],
    events,
  }
}

export async function finishGame(sessionId: string): Promise<void> {
  await sql`
    UPDATE game_sessions
    SET status = 'finished'
    WHERE id = ${sessionId}
  `

  await sql`
    INSERT INTO game_events (session_id, event_type, message)
    VALUES (${sessionId}, 'system', 'The adventure has concluded! Your party has reached the end of their journey.')
  `

  revalidatePath(`/game/${sessionId}`)
}
