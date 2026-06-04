import { getGameSession, getMyPlayer, getSessionPlayers } from "@/app/actions/game-actions"
import { redirect } from "next/navigation"
import { GameRoom } from "@/components/game-room"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"

export const dynamic = "force-dynamic"
export const revalidate = 0

interface GamePageProps {
  params: Promise<{ sessionId: string }>
}

function LoadingFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground">
      <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-card/50 p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <div className="text-center">
          <h2 className="text-xl font-semibold">Loading Adventure...</h2>
          <p className="mt-1 text-sm text-muted-foreground">Preparing your journey</p>
        </div>
      </div>
    </div>
  )
}

async function GameContent({ sessionId }: { sessionId: string }) {
  // Get game session (auth happens inside getGameSession)
  const session = await getGameSession(sessionId)
  if (!session) {
    redirect("/")
  }

  // Get current player
  const player = await getMyPlayer(sessionId)
  if (!player) {
    // User doesn't have a character in this game - redirect to join
    redirect(`/join/${sessionId}`)
  }

  // Get all players
  const players = await getSessionPlayers(sessionId)

  // The Drizzle records already match the snake_case GameSession/Player shapes
  // that GameRoom expects, so they can be passed straight through.
  return <GameRoom session={session} currentPlayer={player} allPlayers={players} />
}

export default async function GamePage({ params }: GamePageProps) {
  const { sessionId } = await params

  return (
    <Suspense fallback={<LoadingFallback />}>
      <GameContent sessionId={sessionId} />
    </Suspense>
  )
}
