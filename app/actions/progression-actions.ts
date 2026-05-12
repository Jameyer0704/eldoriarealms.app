"use server"

import { sql } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { playerSessionAccessSchema } from "@/lib/game/schemas"
import { rollHitPointIncrease, shouldLevelUp } from "@/lib/game/progression"
import { requireSessionPlayer } from "@/lib/player-access"

export async function checkAndLevelUp(sessionId: string, playerToken: string): Promise<boolean> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  const player = await requireSessionPlayer(input.sessionId, input.playerToken)

  if (shouldLevelUp(player.level, player.experience_points)) {
    const newLevel = player.level + 1
    const hpIncrease = rollHitPointIncrease(player.constitution)
    const newMaxHp = player.max_hit_points + hpIncrease

    await sql`
      UPDATE players
      SET 
        level = ${newLevel}, 
        max_hit_points = ${newMaxHp}, 
        hit_points = hit_points + ${hpIncrease}
      WHERE id = ${player.id}
    `

    await sql`
      INSERT INTO game_events (session_id, event_type, message)
      VALUES (
        ${player.session_id}, 
        'system', 
        ${`${player.character_name} has reached Level ${newLevel}! Max HP increased by ${hpIncrease} to ${newMaxHp}.`}
      )
    `

    revalidatePath(`/game/${input.sessionId}`)
    return true
  }

  return false
}

export async function healPlayer(sessionId: string, playerToken: string, amount: number): Promise<void> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  const player = await requireSessionPlayer(input.sessionId, input.playerToken)

  const newHp = Math.min(player.hit_points + amount, player.max_hit_points)

  await sql`
    UPDATE players
    SET hit_points = ${newHp}
    WHERE id = ${player.id}
  `

  revalidatePath(`/game/${input.sessionId}`)
}

export async function updateStoryProgress(
  sessionId: string,
  playerToken: string,
  updates: {
    chapter?: number
    location?: string
    questCompleted?: string
    monsterDefeated?: string
    bossDefeated?: boolean
    storyContext?: string
  },
): Promise<void> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  await requireSessionPlayer(input.sessionId, input.playerToken)
  const [current] = await sql`SELECT * FROM story_progress WHERE session_id = ${input.sessionId}`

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
    WHERE session_id = ${input.sessionId}
  `

  revalidatePath(`/game/${input.sessionId}`)
}

export async function getStoryProgress(sessionId: string, playerToken: string) {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  await requireSessionPlayer(input.sessionId, input.playerToken)
  const [progress] = await sql`
    SELECT * FROM story_progress WHERE session_id = ${input.sessionId}
  `

  return progress
}

export async function saveGameState(sessionId: string, playerToken: string): Promise<void> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  await requireSessionPlayer(input.sessionId, input.playerToken)
  await sql`
    UPDATE game_sessions
    SET updated_at = CURRENT_TIMESTAMP
    WHERE id = ${input.sessionId}
  `
}

export async function restoreGameState(sessionId: string, playerToken: string) {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  await requireSessionPlayer(input.sessionId, input.playerToken)
  const session = await sql`SELECT * FROM game_sessions WHERE id = ${input.sessionId}`
  const players = await sql`SELECT * FROM players WHERE session_id = ${input.sessionId}`
  const progress = await sql`SELECT * FROM story_progress WHERE session_id = ${input.sessionId}`
  const events = await sql`SELECT * FROM game_events WHERE session_id = ${input.sessionId} ORDER BY created_at ASC`

  return {
    session: session[0],
    players,
    progress: progress[0],
    events,
  }
}

export async function finishGame(sessionId: string, playerToken: string): Promise<void> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  await requireSessionPlayer(input.sessionId, input.playerToken)
  await sql`
    UPDATE game_sessions
    SET status = 'finished'
    WHERE id = ${input.sessionId}
  `

  await sql`
    INSERT INTO game_events (session_id, event_type, message)
    VALUES (${input.sessionId}, 'system', 'The adventure has concluded! Your party has reached the end of their journey.')
  `

  revalidatePath(`/game/${input.sessionId}`)
}
