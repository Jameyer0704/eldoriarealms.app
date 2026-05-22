import { getGameSessions } from "./actions/game-actions"
import { HomePageClient } from "@/components/home-page-client"
import type { GameSession } from "@/lib/types"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function Home() {
  let sessions: GameSession[] = []

  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      sessions = await getGameSessions()
    } catch (error) {
      console.error("Failed to load game sessions for lobby:", error)
    }
  }

  return <HomePageClient initialSessions={sessions} />
}
