import { getMyGameSessions } from "./actions/game-actions"
import { HomePageClient } from "@/components/home-page-client"
import type { GameSession } from "@/lib/types"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function Home() {
  const sessions: GameSession[] = []

  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      const dbSessions = await getMyGameSessions()
      // Convert db sessions to typed sessions
      for (const dbSession of dbSessions) {
        sessions.push({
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
        })
      }
    } catch (error) {
      console.error("Failed to load game sessions:", error)
    }
  }

  return <HomePageClient initialSessions={sessions} />
}
