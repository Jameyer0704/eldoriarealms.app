"use server"

import { sql } from "@/lib/db"
import type { GameSession, Player } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { initializeGameStory } from "./game-engine-actions"
import { getCurrentUser } from "@/lib/auth"
import { createOpaqueToken } from "@/lib/tokens"
import { createGameSessionSchema, joinGameSessionSchema, readyStateSchema, playerSessionAccessSchema } from "@/lib/game/schemas"
import { normalizePlayer, requireSessionPlayer } from "@/lib/player-access"

export async function createGameSession(sessionName: string, isSinglePlayer = false): Promise<GameSession> {
  const input = createGameSessionSchema.parse({ sessionName, isSinglePlayer })
  const user = await getCurrentUser()
  const inviteToken = createOpaqueToken()

  const [session] = await sql`
    INSERT INTO game_sessions (name, status, max_players, owner_user_id, invite_token)
    VALUES (${input.sessionName}, ${input.isSinglePlayer ? "playing" : "waiting"}, ${input.isSinglePlayer ? 1 : 4}, ${user?.id || null}, ${inviteToken})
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
    SELECT id, name, status, max_players, created_at, started_at, owner_user_id, content_mode
    FROM game_sessions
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

export async function joinGameSession(
  sessionId: string, 
  playerName: string,
  quickstartOptions?: {
    quickstart?: boolean
    characterName?: string
    characterClass?: string
    characterRace?: string
    stats?: { str: number; dex: number; con: number; int: number; wis: number; cha: number }
    enableVoice?: boolean
    enableImages?: boolean
    matureMode?: boolean
  }
): Promise<Player> {
  const input = joinGameSessionSchema
    .omit({ inviteToken: true })
    .parse({ sessionId, playerName })
  const user = await getCurrentUser()
  const playerToken = createOpaqueToken()

  // Check if session is full
  const players = await sql`
    SELECT COUNT(*) as count FROM players WHERE session_id = ${input.sessionId}
  `

  const session = await getGameSession(input.sessionId)

  if (!session) {
    throw new Error("Game session not found")
  }

  if (Number(players[0].count) >= session.max_players) {
    throw new Error("Game session is full")
  }

  // Handle quickstart character creation
  if (quickstartOptions?.quickstart && quickstartOptions.characterName) {
    const stats = quickstartOptions.stats || { str: 14, dex: 14, con: 14, int: 10, wis: 12, cha: 10 }
    const conMod = Math.floor((stats.con - 10) / 2)
    const baseHp = 10 + conMod // Level 1 starting HP
    
    const [player] = await sql`
      INSERT INTO players (
        session_id, player_name, user_id, player_token,
        character_name, character_class, character_race,
        strength, dexterity, constitution, intelligence, wisdom, charisma,
        hit_points, max_hit_points, armor_class, level, gold, experience_points,
        is_ready
      )
      VALUES (
        ${input.sessionId}, ${input.playerName}, ${user?.id || null}, ${playerToken},
        ${quickstartOptions.characterName}, ${quickstartOptions.characterClass || "Fighter"}, ${quickstartOptions.characterRace || "Human"},
        ${stats.str}, ${stats.dex}, ${stats.con}, ${stats.int}, ${stats.wis}, ${stats.cha},
        ${baseHp}, ${baseHp}, ${10 + Math.floor((stats.dex - 10) / 2)}, 1, 50, 0,
        true
      )
      RETURNING *
    `
    
    // Update session content mode if mature mode enabled
    if (quickstartOptions.matureMode) {
      await sql`
        UPDATE game_sessions SET content_mode = 'mature' WHERE id = ${input.sessionId}
      `
    }

    revalidatePath(`/game/${input.sessionId}`)
    return player as Player
  }

  // Standard player creation (will need to create character separately)
  const [player] = await sql`
    INSERT INTO players (session_id, player_name, user_id, player_token)
    VALUES (${input.sessionId}, ${input.playerName}, ${user?.id || null}, ${playerToken})
    RETURNING *
  `

  revalidatePath(`/game/${input.sessionId}`)
  return player as Player
}

export async function joinGameSessionWithToken(
  sessionId: string,
  playerName: string,
  inviteToken: string,
): Promise<Player> {
  const input = joinGameSessionSchema.parse({ sessionId, playerName, inviteToken })
  const [session] = await sql`
    SELECT id FROM game_sessions
    WHERE id = ${input.sessionId} AND invite_token = ${input.inviteToken}
  `

  if (!session) {
    throw new Error("Invalid invite link")
  }

  return joinGameSession(input.sessionId, input.playerName)
}

export async function getSessionPlayers(sessionId: string): Promise<Player[]> {
  const players = await sql`
    SELECT * FROM players
    WHERE session_id = ${sessionId}
    ORDER BY created_at ASC
  `

  return players as Player[]
}

export async function getPlayerByToken(sessionId: string, playerToken: string): Promise<Player | null> {
  const [player] = await sql`
    SELECT * FROM players
    WHERE session_id = ${sessionId} AND player_token = ${playerToken}
  `

  return player ? normalizePlayer(player as Player) : null
}

export async function updatePlayerReady(sessionId: string, playerToken: string, isReady: boolean): Promise<void> {
  const input = readyStateSchema.parse({ sessionId, playerToken, isReady })
  const player = await requireSessionPlayer(input.sessionId, input.playerToken)

  await sql`
    UPDATE players
    SET is_ready = ${input.isReady}
    WHERE id = ${player.id}
  `

  revalidatePath(`/game/${input.sessionId}`)
}

export async function startGame(sessionId: string, playerToken: string): Promise<void> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  await requireSessionPlayer(input.sessionId, input.playerToken)
  const players = await sql<Player>`SELECT * FROM players WHERE session_id = ${input.sessionId}`
  const [session] = await sql<GameSession>`SELECT * FROM game_sessions WHERE id = ${input.sessionId}`

  if (!session) {
    throw new Error("Game session not found")
  }

  const minimumPlayers = session.max_players === 1 ? 1 : 2
  const canStart =
    players.length >= minimumPlayers && players.every((player) => player.is_ready && player.character_name)
  if (!canStart) {
    throw new Error("All players must create characters and be ready before starting")
  }

  await sql`
    UPDATE game_sessions
    SET status = 'playing', started_at = CURRENT_TIMESTAMP
    WHERE id = ${input.sessionId}
  `

  await initializeGameStory(input.sessionId, input.playerToken)

  revalidatePath(`/game/${input.sessionId}`)
}
