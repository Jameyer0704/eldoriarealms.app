import type { Metadata } from "next"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { getAuthSession, isAdultAccount, isAdultUserId } from "@/lib/auth"
import { signupRedirect } from "@/lib/auth-return-path"
import { eq, and } from "drizzle-orm"
import { redirect } from "next/navigation"
import Link from "next/link"
import { JoinGameClient, type JoinPreview } from "./client"
import { joinBlock, isKicked, parsePartyGate } from "@/lib/game/party-gate"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { publicPageMetadata } from "@/lib/seo/public-routes"

interface JoinPageProps {
  params: Promise<{ sessionId: string }>
}

export async function generateMetadata({ params }: JoinPageProps): Promise<Metadata> {
  const { sessionId } = await params
  return publicPageMetadata({
    title: "Join an adventure — Eldoria",
    path: `/join/${sessionId}`,
    description:
      "A friend invited you to a fantasy adventure in Eldoria. Name your hero and take a seat.",
    image: false,
  })
}

export default async function JoinGamePage({ params }: JoinPageProps) {
  const { sessionId } = await params

  const authSession = await getAuthSession()
  if (!authSession?.user?.id) {
    redirect(signupRedirect(`/join/${sessionId}`))
  }
  const userId = authSession.user.id

  const [dbSession] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId))

  if (!dbSession) {
    return (
      <div className="min-h-dvh overflow-x-hidden safe-area-body bg-background flex items-center justify-center px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="text-center space-y-4 max-w-sm min-w-0">
          <h1 className="text-xl font-bold">Game Not Found</h1>
          <p className="text-sm text-muted-foreground">
            This game session doesn&apos;t exist or has been deleted.
          </p>
          <Link href="/" className="inline-flex items-center min-h-[44px] text-base text-primary underline">
            Return to lobby
          </Link>
        </div>
      </div>
    )
  }

  const [existingPlayer] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))

  if (existingPlayer) {
    redirect(`/game/${sessionId}`)
  }

  if ((dbSession.max_players ?? 1) <= 1) {
    return (
      <div className="min-h-dvh overflow-x-hidden safe-area-body bg-background flex items-center justify-center px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="text-center space-y-4 max-w-sm min-w-0">
          <h1 className="text-xl font-bold">Game Not Found</h1>
          <p className="text-sm text-muted-foreground">
            This game session doesn&apos;t exist or has been deleted.
          </p>
          <Link href="/" className="inline-flex items-center min-h-[44px] text-base text-primary underline">
            Return to lobby
          </Link>
        </div>
      </div>
    )
  }

  const sessionPlayers = await db.select().from(players).where(eq(players.session_id, sessionId))
  const maxPlayers = dbSession.max_players || 4

  let gate: JoinPreview["gate"] = "open"
  if (sessionPlayers.length >= maxPlayers) {
    gate = "full"
  } else {
    const memory = parseStoryMemory(dbSession.story_memory)
    const partyGate = parsePartyGate(memory?.partyGate)
    const adult = (await isAdultUserId(userId)) && (await isAdultAccount())
    const block = joinBlock({
      contentMode: dbSession.content_mode,
      adult,
      kicked: isKicked(partyGate, userId),
    })
    if (block === "age") gate = "age"
    else if (block === "kicked") gate = "kicked"
  }

  const preview: JoinPreview = {
    sessionId,
    name: dbSession.name,
    gate,
  }

  if (gate === "full") {
    return (
      <div className="min-h-dvh overflow-x-hidden safe-area-body bg-background flex items-center justify-center px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="text-center space-y-4 max-w-sm min-w-0 w-full">
          <h1 className="text-xl font-bold">Game full</h1>
          <p className="text-sm text-muted-foreground">This table has no open seats.</p>
          <Link href="/" className="inline-flex items-center min-h-[44px] text-base text-primary underline">
            Return to lobby
          </Link>
        </div>
      </div>
    )
  }

  return <JoinGameClient preview={preview} />
}