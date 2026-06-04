import { getMyGameSessions } from "./actions/game-actions"
import { HomePageClient } from "@/components/home-page-client"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function Home() {
  const sessions = []

  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      const dbSessions = await getMyGameSessions()
      // Sessions are already in the correct format from the database
      sessions.push(...dbSessions)
    } catch (error) {
      console.error("Failed to load game sessions:", error)
    }
  }

  return <HomePageClient initialSessions={sessions} />
}
