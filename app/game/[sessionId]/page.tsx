import { headers } from "next/headers"
import { readPlayStreakDays } from "@/app/actions/milestone-actions"
import { usPurchasesAllowedFromHeaders } from "@/lib/billing/us-purchase"
import { getGameSession, getMyPlayer, getSessionPlayers } from "@/app/actions/game-actions"
import { isGuest, requirePlayUser, AuthRequiredError, type RequirePlayUserOptions } from "@/lib/auth"
import { verifyGuestPlayTicket } from "@/lib/auth/guest-play-ticket"
import { runWithPlayUserBootstrap } from "@/lib/auth/play-user-store"
import { redirect } from "next/navigation"
import { GameRoom } from "@/components/game-room"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const metadata = { robots: { index: false, follow: false } }

interface GamePageProps {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ guest_play?: string }>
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

async function GameContent({ sessionId, playUserId }: { sessionId: string; playUserId: string }) {
  const usPurchasesAllowed = usPurchasesAllowedFromHeaders(await headers())
  const [session, player, guest, playStreak] = await Promise.all([
    getGameSession(sessionId, playUserId),
    getMyPlayer(sessionId, playUserId),
    isGuest(),
    readPlayStreakDays(),
  ])

  if (!session) {
    redirect("/")
  }

  if (!player) {
    redirect(`/join/${sessionId}`)
  }

  const players = await getSessionPlayers(sessionId, playUserId)

  const exploreScenesByLocationId = serializeExploreScenesPack()

  return (
    <GameRoom
      session={session}
      currentPlayer={player}
      allPlayers={players}
      isGuest={guest}
      playStreak={playStreak}
      usPurchasesAllowed={usPurchasesAllowed}
      exploreScenesByLocationId={exploreScenesByLocationId}
    />
  )
}

export default async function GamePage({ params, searchParams }: GamePageProps) {
  const { sessionId } = await params
  const query = await searchParams

  let playOpts: RequirePlayUserOptions | undefined
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  if (query.guest_play && secret) {
    const guestId = verifyGuestPlayTicket(query.guest_play, sessionId, secret)
    if (guestId) playOpts = { attestedGuestUserId: guestId }
  }

  return runWithPlayUserBootstrap(playOpts, () => gamePageWithPlayGate(sessionId, playOpts))
}

async function gamePageWithPlayGate(sessionId: string, playOpts: RequirePlayUserOptions | undefined) {
  let playUserId: string
  try {
    playUserId = (await requirePlayUser(playOpts)).id
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect("/")
    throw err
  }

  return (
    <Suspense fallback={<LoadingFallback />}>
      <GameContent sessionId={sessionId} playUserId={playUserId} />
    </Suspense>
  )
}
