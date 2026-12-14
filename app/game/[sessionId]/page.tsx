import { headers } from "next/headers"
import { readPlayStreakDays } from "@/app/actions/milestone-actions"
import { usPurchasesAllowedFromHeaders } from "@/lib/billing/us-purchase"
import { getGameSession, getMyPlayer, getSessionPlayers } from "@/app/actions/game-actions"
import { getAuthSession, isGuest } from "@/lib/auth"
import { signupRedirect } from "@/lib/auth-return-path"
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
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background text-foreground">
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
  const usPurchasesAllowed = usPurchasesAllowedFromHeaders(await headers())
  const [session, player, guest, playStreak] = await Promise.all([
    getGameSession(sessionId),
    getMyPlayer(sessionId),
    isGuest(),
    readPlayStreakDays(),
  ])

  if (!session) {
    redirect("/")
  }

  if (!player) {
    redirect(`/join/${sessionId}`)
  }

  const players = await getSessionPlayers(sessionId)

  return (
    <GameRoom
      session={session}
      currentPlayer={player}
      allPlayers={players}
      isGuest={guest}
      playStreak={playStreak}
      usPurchasesAllowed={usPurchasesAllowed}
    />
  )
}

export default async function GamePage({ params }: GamePageProps) {
  const { sessionId } = await params

  const authSession = await getAuthSession()
  if (!authSession?.user?.id) {
    redirect(signupRedirect(`/game/${sessionId}`))
  }

  return (
    <Suspense fallback={<LoadingFallback />}>
      <GameContent sessionId={sessionId} />
    </Suspense>
  )
}
