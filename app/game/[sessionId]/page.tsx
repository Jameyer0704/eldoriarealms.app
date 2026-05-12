import { getGameSession, getSessionPlayers } from "@/app/actions/game-actions"
import { getPlayer } from "@/app/actions/character-actions"
import { redirect } from "next/navigation"
import { GameRoom } from "@/components/game-room"

export const dynamic = "force-dynamic"
export const revalidate = 0

interface GamePageProps {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ playerId?: string }>
}

export default async function GamePage({ params, searchParams }: GamePageProps) {
  const { sessionId } = await params
  const { playerId } = await searchParams

  console.log("[v0] GamePage loading:", { sessionId, playerId })

  if (!playerId) {
    console.log("[v0] No playerId, redirecting to home")
    redirect("/")
  }

  const session = await getGameSession(sessionId)
  const player = await getPlayer(playerId)
  const players = await getSessionPlayers(sessionId)

  console.log("[v0] GamePage data loaded:", {
    hasSession: !!session,
    hasPlayer: !!player,
    playerCharacter: player?.character_name,
    playerReady: player?.is_ready,
  })

  if (!session || !player) {
    console.log("[v0] Missing session or player, redirecting to home")
    redirect("/")
  }

  return <GameRoom session={session} currentPlayer={player} allPlayers={players} />
}
