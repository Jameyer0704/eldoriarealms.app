"use server"

import { db } from "@/lib/db/index"
import { gameSessions, players, sessionInvites, gameEvents } from "@/lib/db/schema"
import { getUserId, requireAuth } from "@/lib/auth"
import { eq, and, desc, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { randomUUID } from "crypto"
import { z } from "zod"

// Validation schemas
const createSessionSchema = z.object({
  sessionName: z.string().min(1).max(100),
  isSinglePlayer: z.boolean().default(false),
  matureMode: z.boolean().default(false),
})

const joinSessionSchema = z.object({
  session_id: z.string().uuid(),
  character_name: z.string().min(1).max(100),
  character_class: z.string().min(1).max(50),
  character_race: z.string().min(1).max(50),
  stats: z.object({
    str: z.number().min(1).max(20),
    dex: z.number().min(1).max(20),
    con: z.number().min(1).max(20),
    int: z.number().min(1).max(20),
    wis: z.number().min(1).max(20),
    cha: z.number().min(1).max(20),
  }).optional(),
})

// Types
export type GameSession = typeof gameSessions.$inferSelect
export type Player = typeof players.$inferSelect

// Create a new game session
export async function createGameSession(
  sessionName: string,
  isSinglePlayer = false,
  matureMode = false
): Promise<GameSession> {
  const input = createSessionSchema.parse({ sessionName, isSinglePlayer, matureMode })
  const userId = await getUserId()

  const sessionId = randomUUID()
  
  const [session] = await db.insert(gameSessions).values({
    id: sessionId,
    userId,
    name: input.sessionName,
    status: input.isSinglePlayer ? "active" : "waiting",
    matureMode: input.matureMode,
    turnOrder: [],
    currentTurnPlayerId: null,
  }).returning()

  revalidatePath("/")
  return session
}

// Get user's game sessions (sessions they own or are a player in)
export async function getMyGameSessions(): Promise<GameSession[]> {
  const userId = await getUserId()
  
  // Get sessions user owns
  const ownedSessions = await db.select().from(gameSessions)
    .where(eq(gameSessions.owner_user_id, userId))
    .orderBy(desc(gameSessions.createdAt))

  // Get sessions user is playing in
  const playerRecords = await db.select({ session_id: players.session_id })
    .from(players)
    .where(eq(players.user_id, userId))

  const playerSessionIds = playerRecords.map(p => p.session_id)
  
  // Get those sessions if not already owned
  let joinedSessions: GameSession[] = []
  if (playerSessionIds.length > 0) {
    const allJoinedSessions = await db.select().from(gameSessions)
      .where(sql`${gameSessions.id} = ANY(${playerSessionIds})`)
    
    // Filter out ones we already own
    const ownedIds = new Set(ownedSessions.map(s => s.id))
    joinedSessions = allJoinedSessions.filter(s => !ownedIds.has(s.id))
  }

  return [...ownedSessions, ...joinedSessions]
}

// Get a single game session
export async function getGameSession(session_id: string): Promise<GameSession | null> {
  const userId = await getUserId()
  
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))

  if (!session) return null
  
  // Verify user has access (owns or is a player)
  if (session.userId === userId) return session
  
  const [playerAccess] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!playerAccess) {
    throw new Error("You don't have access to this game session")
  }
  
  return session
}

// Create an invite link for a session
export async function createSessionInvite(session_id: string, maxUses?: number): Promise<string> {
  const userId = await getUserId()
  
  // Verify user owns the session
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  const inviteToken = randomUUID()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  
  await db.insert(sessionInvites).values({
    id: randomUUID(),
    sessionId,
    createdByUserId: userId,
    inviteToken,
    expiresAt,
    maxUses: maxUses || null,
    currentUses: 0,
  })
  
  return inviteToken
}

// Join a game session via invite
export async function joinGameSessionWithInvite(
  inviteToken: string,
  character_name: string,
  character_class: string,
  character_race: string,
  stats?: { str: number; dex: number; con: number; int: number; wis: number; cha: number }
): Promise<Player> {
  const userId = await getUserId()
  
  // Find the invite
  const [invite] = await db.select().from(sessionInvites)
    .where(eq(sessionInvites.inviteToken, inviteToken))
  
  if (!invite) {
    throw new Error("Invalid invite link")
  }
  
  if (new Date() > invite.expiresAt) {
    throw new Error("This invite link has expired")
  }
  
  if (invite.maxUses && invite.currentUses >= invite.maxUses) {
    throw new Error("This invite link has reached its maximum uses")
  }
  
  // Check if user already has a player in this session
  const [existingPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, invite.session_id),
      eq(players.user_id, userId)
    ))
  
  if (existingPlayer) {
    throw new Error("You already have a character in this game")
  }
  
  // Check if session is full (max 4 players)
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, invite.session_id))
  
  if (sessionPlayers.length >= 4) {
    throw new Error("This game session is full")
  }
  
  // Calculate stats
  const playerStats = stats || { str: 14, dex: 14, con: 14, int: 10, wis: 12, cha: 10 }
  const conMod = Math.floor((playerStats.con - 10) / 2)
  const dexMod = Math.floor((playerStats.dex - 10) / 2)
  const baseHp = 10 + conMod
  
  // Create the player
  const playerId = randomUUID()
  const [player] = await db.insert(players).values({
    id: playerId,
    userId,
    session_id: invite.sessionId,
    characterName,
    characterClass,
    characterRace,
    strength: playerStats.str,
    dexterity: playerStats.dex,
    constitution: playerStats.con,
    intelligence: playerStats.int,
    wisdom: playerStats.wis,
    charisma: playerStats.cha,
    hit_points: baseHp,
    max_hit_points: baseHp,
    armor_class: 10 + dexMod,
    isConnected: true,
    lastActivityAt: new Date(),
  }).returning()
  
  // Increment invite usage
  await db.update(sessionInvites)
    .set({ currentUses: invite.currentUses + 1 })
    .where(eq(sessionInvites.id, invite.id))
  
  // Update turn order
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, invite.session_id))
  
  const currentTurnOrder = (session.turnOrder as string[]) || []
  await db.update(gameSessions)
    .set({ 
      turnOrder: [...currentTurnOrder, playerId],
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, invite.session_id))
  
  revalidatePath(`/game/${invite.sessionId}`)
  return player
}

// Join a game session (anyone can join with the session ID)
export async function joinGameSession(
  session_id: string,
  character_name: string,
  character_class: string,
  character_race: string,
  stats?: { str: number; dex: number; con: number; int: number; wis: number; cha: number }
): Promise<Player> {
  const input = joinSessionSchema.parse({ 
    sessionId, 
    characterName, 
    characterClass, 
    characterRace,
    stats 
  })
  const userId = await getUserId()
  
  // Verify session exists
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, input.session_id))
  
  if (!session) {
    throw new Error("Game session not found")
  }
  
  // Check if session is full (max 4 players)
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, input.session_id))
  
  if (sessionPlayers.length >= 4) {
    throw new Error("This game is full (max 4 players)")
  }
  
  // Check if user already has a player
  const [existingPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, input.session_id),
      eq(players.user_id, userId)
    ))
  
  if (existingPlayer) {
    return existingPlayer
  }
  
  // Calculate stats
  const playerStats = input.stats || { str: 14, dex: 14, con: 14, int: 10, wis: 12, cha: 10 }
  const conMod = Math.floor((playerStats.con - 10) / 2)
  const dexMod = Math.floor((playerStats.dex - 10) / 2)
  const baseHp = 10 + conMod
  
  // Create the player
  const playerId = randomUUID()
  const [player] = await db.insert(players).values({
    id: playerId,
    userId,
    session_id: input.session_id,
    character_name: input.character_name,
    character_class: input.character_class,
    character_race: input.character_race,
    strength: playerStats.str,
    dexterity: playerStats.dex,
    constitution: playerStats.con,
    intelligence: playerStats.int,
    wisdom: playerStats.wis,
    charisma: playerStats.cha,
    hit_points: baseHp,
    max_hit_points: baseHp,
    armor_class: 10 + dexMod,
    isConnected: true,
    lastActivityAt: new Date(),
  }).returning()
  
  // Update turn order and set first player as current turn
  const currentTurnOrder = (session.turnOrder as string[]) || []
  const newTurnOrder = [...currentTurnOrder, playerId]
  
  await db.update(gameSessions)
    .set({ 
      turnOrder: newTurnOrder,
      currentTurnPlayerId: newTurnOrder[0], // First player gets first turn
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, input.session_id))
  
  revalidatePath(`/game/${input.session_id}`)
  return player
}

// Get players in a session
export async function getSessionPlayers(session_id: string): Promise<Player[]> {
  const userId = await getUserId()
  
  // Verify user has access
  await getGameSession(session_id) // This will throw if no access
  
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))
    .orderBy(players.createdAt)
  
  return sessionPlayers
}

// Get current user's player in a session
export async function getMyPlayer(session_id: string): Promise<Player | null> {
  const userId = await getUserId()
  
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  return player || null
}

// Start the game (owner only)
export async function startGame(session_id: string): Promise<void> {
  const userId = await getUserId()
  
  // Verify ownership
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  if (session.status !== "waiting") {
    throw new Error("Game has already started")
  }
  
  // Get players
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))
  
  if (sessionPlayers.length === 0) {
    throw new Error("Need at least one player to start")
  }
  
  // Determine turn order (by initiative/dexterity)
  const sortedPlayers = sessionPlayers.sort((a, b) => b.dexterity - a.dexterity)
  const turnOrder = sortedPlayers.map(p => p.id)
  
  // Start the game
  await db.update(gameSessions)
    .set({
      status: "active",
      turnOrder,
      currentTurnPlayerId: turnOrder[0],
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, session_id))
  
  // Add game started event
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    event_type: "game_started",
    message: "The adventure begins! Roll for initiative!",
  })
  
  revalidatePath(`/game/${sessionId}`)
}

// Advance to next turn
export async function advanceTurn(session_id: string): Promise<void> {
  const userId = await getUserId()
  
  // Get session
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))
  
  if (!session) {
    throw new Error("Session not found")
  }
  
  // Get current player (verify it's their turn)
  const [currentPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!currentPlayer) {
    throw new Error("You are not in this game")
  }
  
  // Only the current turn player or owner can advance turn
  const isOwner = session.userId === userId
  const isCurrentTurn = session.currentTurnPlayerId === currentPlayer.id
  
  if (!isOwner && !isCurrentTurn) {
    throw new Error("It's not your turn")
  }
  
  // Find next player in turn order
  const turnOrder = (session.turnOrder as string[]) || []
  const currentIndex = turnOrder.indexOf(session.currentTurnPlayerId || "")
  const nextIndex = (currentIndex + 1) % turnOrder.length
  const nextPlayerId = turnOrder[nextIndex]
  
  // Update session
  await db.update(gameSessions)
    .set({
      currentTurnPlayerId: nextPlayerId,
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, session_id))
  
  // Get next player's name for event
  const [nextPlayer] = await db.select().from(players)
    .where(eq(players.id, nextPlayerId))
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    event_type: "turn_change",
    message: `It is now ${nextPlayer?.characterName || "Unknown"}'s turn.`,
  })
  
  revalidatePath(`/game/${sessionId}`)
}

// Check if it's the user's turn
export async function isMyTurn(session_id: string): Promise<boolean> {
  const userId = await getUserId()
  
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))
  
  if (!session) return false
  
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) return false
  
  return session.currentTurnPlayerId === player.id
}

// Get whose turn it is
export async function getCurrentTurnPlayer(session_id: string): Promise<Player | null> {
  await requireAuth()
  
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))
  
  if (!session || !session.currentTurnPlayerId) return null
  
  const [player] = await db.select().from(players)
    .where(eq(players.id, session.currentTurnPlayerId))
  
  return player || null
}

// Update player connection status
export async function updatePlayerConnection(session_id: string, isConnected: boolean): Promise<void> {
  const userId = await getUserId()
  
  await db.update(players)
    .set({
      isConnected,
      lastActivityAt: new Date(),
      updated_at: new Date(),
    })
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  revalidatePath(`/game/${sessionId}`)
}

// Save and leave the game - mark player as disconnected
export async function saveAndLeaveGame(session_id: string): Promise<void> {
  const userId = await getUserId()
  
  // Verify player is in this session
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) {
    throw new Error("You are not a player in this session")
  }
  
  // Mark player as disconnected
  await db.update(players)
    .set({
      isConnected: false,
      lastActivityAt: new Date(),
      updated_at: new Date(),
    })
    .where(eq(players.id, player.id))
  
  // Add event log
  await db.insert(gameEvents).values({
    sessionId,
    player_id: player.id,
    userId,
    event_type: "player_left",
    message: `${player.character_name} has left the game.`,
  })
  
  // Check if all players are disconnected - if so, pause the game
  const connectedPlayers = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.isConnected, true)
    ))
  
  if (connectedPlayers.length === 0) {
    // All players left, pause the game
    await db.update(gameSessions)
      .set({
        status: "paused",
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, session_id))
    
    await db.insert(gameEvents).values({
      sessionId,
      userId,
      event_type: "game_paused",
      message: "All players have disconnected. Game has been automatically paused.",
    })
  }
  
  revalidatePath(`/game/${sessionId}`)
  revalidatePath("/")
}

// Mark player as ready/not ready
export async function updatePlayerReady(session_id: string, isReady: boolean): Promise<void> {
  const userId = await getUserId()
  
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) {
    throw new Error("You are not a player in this session")
  }
  
  // Note: We don't have an 'is_ready' column - we could add it if needed
  // For now, just update the lastActivityAt to show the player is active
  await db.update(players)
    .set({
      isConnected: true,
      lastActivityAt: new Date(),
      updated_at: new Date(),
    })
    .where(eq(players.id, player.id))
  
  revalidatePath(`/game/${sessionId}`)
}

// Pause the game (owner only)
export async function pauseGame(session_id: string): Promise<void> {
  const userId = await getUserId()
  
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  await db.update(gameSessions)
    .set({
      status: "paused",
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, session_id))
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    event_type: "game_paused",
    message: "The game has been paused.",
  })
  
  revalidatePath(`/game/${sessionId}`)
}

// Resume the game (owner only)
export async function resumeGame(session_id: string): Promise<void> {
  const userId = await getUserId()
  
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  await db.update(gameSessions)
    .set({
      status: "active",
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, session_id))
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    event_type: "game_resumed",
    message: "The game has resumed!",
  })
  
  revalidatePath(`/game/${sessionId}`)
}

// Get game events
export async function getGameEvents(session_id: string, limit = 50): Promise<typeof gameEvents.$inferSelect[]> {
  const userId = await getUserId()
  
  // Verify access
  await getGameSession(session_id)
  
  const events = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(desc(gameEvents.createdAt))
    .limit(limit)
  
  return events.reverse() // Return in chronological order
}

// Add a game event
export async function addGameEvent(
  session_id: string,
  event_type: string,
  message: string,
  diceData?: unknown
): Promise<void> {
  const userId = await getUserId()
  
  // Verify access
  await getGameSession(session_id)
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    eventType,
    message,
    dice_data: diceData || null,
  })
  
  revalidatePath(`/game/${sessionId}`)
}
