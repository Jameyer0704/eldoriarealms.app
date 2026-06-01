import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { eq, and } from "drizzle-orm"
import { redirect } from "next/navigation"
import { JoinGameClient } from "./client"
import type { GameSession } from "@/lib/types"

interface JoinPageProps {
  params: Promise<{ sessionId: string }>
}

export default async function JoinGamePage({ params }: JoinPageProps) {
  const { sessionId } = await params
  
  // Get user ID (auto-creates anonymous user if needed)
  const userId = await getUserId()
  
  // Check if session exists
  const [dbSession] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, sessionId))
  
  if (!dbSession) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-sm">
          <h1 className="text-xl font-bold">Game Not Found</h1>
          <p className="text-sm text-muted-foreground">
            This game session doesn&apos;t exist or has been deleted.
          </p>
          <a href="/" className="inline-block text-sm text-primary underline">
            Return to lobby
          </a>
        </div>
      </div>
    )
  }
  
  // Check if user already has a player in this session
  const [existingPlayer] = await db.select().from(players)
    .where(and(
      eq(players.sessionId, sessionId),
      eq(players.userId, userId)
    ))
  
  // If already in the game, redirect to game
  if (existingPlayer) {
    redirect(`/game/${sessionId}`)
  }
  
  // Check if session is full (max 4 players)
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.sessionId, sessionId))
  
  if (sessionPlayers.length >= 4) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-sm">
          <h1 className="text-xl font-bold">Game Full</h1>
          <p className="text-sm text-muted-foreground">
            This game already has the maximum of 4 players.
          </p>
          <a href="/" className="inline-block text-sm text-primary underline">
            Return to lobby
          </a>
        </div>
      </div>
    )
  }
  
  // Type-safe session object
  const session: GameSession = {
    id: dbSession.id,
    userId: dbSession.userId,
    name: dbSession.name,
    description: dbSession.description,
    status: dbSession.status as "waiting" | "playing" | "paused" | "finished",
    currentTurnPlayerId: dbSession.currentTurnPlayerId,
    turnOrder: dbSession.turnOrder,
    matureMode: dbSession.matureMode,
    createdAt: dbSession.createdAt,
    updatedAt: dbSession.updatedAt,
  }
  
  // Show join form
  return <JoinGameClient session={session} />
}
