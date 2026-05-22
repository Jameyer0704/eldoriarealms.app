import { getGameSession, getPlayerByToken, getSessionPlayers } from "@/app/actions/game-actions"
import { redirect } from "next/navigation"
import { GameRoom } from "@/components/game-room"
import { SessionRecovery } from "@/components/session-recovery"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"

export const dynamic = "force-dynamic"
export const revalidate = 0

interface GamePageProps {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ token?: string }>
}

function LoadingFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-stone-950 text-stone-100">
      <div className="flex flex-col items-center gap-4 rounded-lg border border-stone-800 bg-stone-900/50 p-8">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
        <div className="text-center">
          <h2 className="text-xl font-semibold">Loading Adventure...</h2>
          <p className="mt-1 text-sm text-stone-400">Preparing your journey</p>
        </div>
      </div>
    </div>
  )
}

async function GameContent({ sessionId, token }: { sessionId: string; token?: string }) {
  if (!token) {
    // This will be handled by SessionRecovery on the client
    // Return a placeholder that triggers client-side recovery
    return null
  }

  const session = await getGameSession(sessionId)
  const player = await getPlayerByToken(sessionId, token)
  const players = await getSessionPlayers(sessionId)

  if (!session || !player) {
    redirect("/")
  }

  return <GameRoom session={session} currentPlayer={player} allPlayers={players} />
}

export default async function GamePage({ params, searchParams }: GamePageProps) {
  const { sessionId } = await params
  const { token } = await searchParams

  return (
    <Suspense fallback={<LoadingFallback />}>
      <SessionRecovery sessionId={sessionId}>
        <GameContent sessionId={sessionId} token={token} />
      </SessionRecovery>
    </Suspense>
  )
}
