"use server"

import { sql } from "@/lib/db"
import type { GameSession, Player } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { initializeGameStory, deleteGameSession } from "./game-engine-actions"

export async function createGameSession(sessionName: string, isSinglePlayer = false): Promise<GameSession> {
  const [session] = await sql`
    INSERT INTO game_sessions (name, status, max_players)
    VALUES (${sessionName}, ${isSinglePlayer ? "playing" : "waiting"}, ${isSinglePlayer ? 1 : 4})
    RETURNING *
  `

  // Create initial story progress
  await sql`
    INSERT INTO story_progress (session_id, chapter, location, story_context)
    VALUES (${session.id}, 1, 'Starting Village', 'A new adventure begins...')
  `

  // Don't initialize game story here - it needs players with characters first

  revalidatePath("/")
  return session as GameSession
}

export async function getGameSessions(): Promise<GameSession[]> {
  const sessions = await sql`
    SELECT * FROM game_sessions
    WHERE status != 'finished'
    ORDER BY created_at DESC
  `

  return sessions as GameSession[]
}

export async function getGameSession(sessionId: string): Promise<GameSession | null> {
  const [session] = await sql`
    SELECT * FROM game_sessions
    WHERE id = ${sessionId}
  `

  return session as GameSession | null
}

export async function joinGameSession(sessionId: string, playerName: string): Promise<Player> {
  // Check if session is full
  const players = await sql`
    SELECT COUNT(*) as count FROM players WHERE session_id = ${sessionId}
  `

  const session = await getGameSession(sessionId)

  if (!session) {
    throw new Error("Game session not found")
  }

  if (Number(players[0].count) >= session.max_players) {
    throw new Error("Game session is full")
  }

  const [player] = await sql`
    INSERT INTO players (session_id, player_name)
    VALUES (${sessionId}, ${playerName})
    RETURNING *
  `

  revalidatePath(`/game/${sessionId}`)
  return player as Player
}

export async function getSessionPlayers(sessionId: string): Promise<Player[]> {
  const players = await sql`
    SELECT * FROM players
    WHERE session_id = ${sessionId}
    ORDER BY created_at ASC
  `

  return players as Player[]
}

export async function updatePlayerReady(playerId: string, isReady: boolean): Promise<void> {
  await sql`
    UPDATE players
    SET is_ready = ${isReady}
    WHERE id = ${playerId}
  `

  const [player] = await sql`SELECT session_id FROM players WHERE id = ${playerId}`
  revalidatePath(`/game/${player.session_id}`)
}

export async function startGame(sessionId: string): Promise<void> {
  await sql`
    UPDATE game_sessions
    SET status = 'playing', started_at = CURRENT_TIMESTAMP
    WHERE id = ${sessionId}
  `

  await initializeGameStory(sessionId)

  revalidatePath(`/game/${sessionId}`)
}

export { deleteGameSession }
