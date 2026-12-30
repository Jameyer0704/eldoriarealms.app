import { cookies, headers } from "next/headers"
import { readPlayStreakDays } from "@/app/actions/milestone-actions"
import { usPurchasesAllowedFromHeaders } from "@/lib/billing/us-purchase"
import { getGameSession, getMyPlayer, getSessionPlayers } from "@/app/actions/game-actions"
import { isGuest, requirePlayUser, AuthRequiredError, type RequirePlayUserOptions } from "@/lib/auth"
import { GUEST_PLAY_COOKIE } from "@/lib/auth/guest-play-cookie"
import { verifyGuestPlayTicket } from "@/lib/auth/guest-play-ticket"
import { runWithPlayUserBootstrap } from "@/lib/auth/play-user-store"
import { canShowSharePublishControl } from "@/components/share/share-publish-visibility"
import { notFound, redirect } from "next/navigation"
import { isGameSessionAccessDenied } from "@/lib/auth/game-session-access"
import { GameRoom } from "@/components/game-room"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const metadata = { robots: { index: false, follow: false } }

interface GamePageProps {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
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
  let session: Awaited<ReturnType<typeof getGameSession>>
  let player: Awaited<ReturnType<typeof getMyPlayer>>
  let guest: Awaited<ReturnType<typeof isGuest>>
  let playStreak: Awaited<ReturnType<typeof readPlayStreakDays>>
  try {
    ;[session, player, guest, playStreak] = await Promise.all([
      getGameSession(sessionId, playUserId),
      getMyPlayer(sessionId, playUserId),
      isGuest(),
      readPlayStreakDays(),
    ])
  } catch (err) {
    if (isGameSessionAccessDenied(err)) notFound()
    throw err
  }

  if (!session) {
    notFound()
  }

  if (!player) {
    redirect(`/join/${sessionId}`)
  }

  let players: Awaited<ReturnType<typeof getSessionPlayers>>
  try {
    players = await getSessionPlayers(sessionId, playUserId)
  } catch (err) {
    if (isGameSessionAccessDenied(err)) notFound()
    throw err
  }

  const exploreScenesByLocationId = serializeExploreScenesPack()

  return (
    <GameRoom
      session={session}
      currentPlayer={player}
      allPlayers={players}
      isGuest={guest}
      canPublishShareMoment={await canShowSharePublishControl({
        sessionId,
        playUserId,
        ownerUserId: session.owner_user_id,
        guest,
        contentMode: session.content_mode,
      })}
      playStreak={playStreak}
      usPurchasesAllowed={usPurchasesAllowed}
      exploreScenesByLocationId={exploreScenesByLocationId}
    />
  )
}

export default async function GamePage({ params, searchParams }: GamePageProps) {
  const { sessionId } = await params
  const query = await searchParams

  const guestPlay = typeof query.guest_play === "string" ? query.guest_play : undefined
  if (guestPlay) {
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === "string") next.set(key, value)
    }
    redirect(`/game/${sessionId}/guest-play?${next.toString()}`)
  }

  let playOpts: RequirePlayUserOptions | undefined
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  const cookieTicket = (await cookies()).get(GUEST_PLAY_COOKIE)?.value
  if (cookieTicket && secret) {
    const guestId = verifyGuestPlayTicket(cookieTicket, sessionId, secret)
    if (guestId) playOpts = { attestedGuestUserId: guestId }
  }

  return runWithPlayUserBootstrap(playOpts, () => gamePageWithPlayGate(sessionId, playOpts))
}

async function assertGamePageSessionAccess(sessionId: string, playUserId: string) {
  try {
    const session = await getGameSession(sessionId, playUserId)
    if (!session) notFound()
  } catch (err) {
    if (isGameSessionAccessDenied(err)) notFound()
    throw err
  }
}

async function gamePageWithPlayGate(sessionId: string, playOpts: RequirePlayUserOptions | undefined) {
  let playUserId: string
  try {
    playUserId = (await requirePlayUser(playOpts)).id
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect("/")
    throw err
  }

  // Membership is checked before Suspense so a denied session responds 404.
  await assertGamePageSessionAccess(sessionId, playUserId)

  return (
    <Suspense fallback={<LoadingFallback />}>
      <GameContent sessionId={sessionId} playUserId={playUserId} />
    </Suspense>
  )
}
