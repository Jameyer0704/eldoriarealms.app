import { getMyGameSessions, GameSession } from "./actions/game-actions"
import { HomePageClient } from "@/components/home-page-client"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function Home() {
  let sessions: GameSession[] = []

  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      sessions = await getMyGameSessions()
    } catch (error) {
      console.error("Failed to load game sessions:", error)
    }
  }

  return <HomePageClient initialSessions={sessions} />
}
