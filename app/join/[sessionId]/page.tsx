import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { eq, and } from "drizzle-orm"
import { redirect } from "next/navigation"
import Link from "next/link"
import { JoinGameClient } from "./client"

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
          <Link href="/" className="inline-block text-sm text-primary underline">
            Return to lobby
          </Link>
        </div>
      </div>
    )
  }

  // Check if user already has a player in this session
  const [existingPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, sessionId),
      eq(players.user_id, userId)
    ))

  // If already in the game, redirect to game
  if (existingPlayer) {
    redirect(`/game/${sessionId}`)
  }

  // Check if session is full (max 4 players)
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, sessionId))

  if (sessionPlayers.length >= (dbSession.max_players || 4)) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-sm">
          <h1 className="text-xl font-bold">Game Full</h1>
          <p className="text-sm text-muted-foreground">
            This game already has the maximum of {dbSession.max_players || 4} players.
          </p>
          <Link href="/" className="inline-block text-sm text-primary underline">
            Return to lobby
          </Link>
        </div>
      </div>
    )
  }

  // Show join form - pass session with snake_case properties
  return <JoinGameClient session={dbSession} />
}
