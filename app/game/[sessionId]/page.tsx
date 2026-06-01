import { getGameSession, getMyPlayer, getSessionPlayers } from "@/app/actions/game-actions"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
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
  // Check authentication
  const authSession = await auth.api.getSession({ headers: await headers() })
  
  if (!authSession?.user) {
    redirect(`/sign-in?redirect=/game/${sessionId}`)
  }
  
  // Get game session
  const session = await getGameSession(sessionId)
  if (!session) {
    redirect("/")
  }
  
  // Get current player
  const player = await getMyPlayer(sessionId)
  if (!player) {
    // User is authenticated but not in this game
    // Could redirect to join page or show error
    redirect("/")
  }
  
  // Get all players
  const players = await getSessionPlayers(sessionId)

  // Map session and player to GameRoom expected format
  const gameSession = {
    ...session,
    // Map new schema to old types for backward compatibility
    max_players: 4,
    current_story_step: 1,
    created_at: session.createdAt.toISOString(),
    started_at: session.createdAt.toISOString(),
    updated_at: session.updatedAt.toISOString(),
    content_mode: session.matureMode ? "mature" : "standard",
  }
  
  const currentPlayer = {
    ...player,
    // Map new schema to old types
    player_name: player.characterName,
    character_name: player.characterName,
    character_class: player.characterClass,
    character_race: player.characterRace,
    hit_points: player.hitPoints,
    max_hit_points: player.maxHitPoints,
    armor_class: player.armorClass,
    experience_points: player.experience,
    is_ready: true,
    player_token: player.id, // Use ID as pseudo-token for compatibility
  }
  
  const allPlayers = players.map(p => ({
    ...p,
    player_name: p.characterName,
    character_name: p.characterName,
    character_class: p.characterClass,
    character_race: p.characterRace,
    hit_points: p.hitPoints,
    max_hit_points: p.maxHitPoints,
    armor_class: p.armorClass,
    experience_points: p.experience,
    is_ready: true,
    player_token: p.id,
  }))

  return <GameRoom session={gameSession as any} currentPlayer={currentPlayer as any} allPlayers={allPlayers as any} />
}

export default async function GamePage({ params }: GamePageProps) {
  const { sessionId } = await params

  return (
    <Suspense fallback={<LoadingFallback />}>
      <GameContent sessionId={sessionId} />
    </Suspense>
  )
}
