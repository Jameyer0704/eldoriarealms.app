import { getMyGameSessions, GameSession } from "./actions/game-actions"
import { HomePageClient } from "@/components/home-page-client"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function Home() {
  let sessions: GameSession[] = []

  // Check if user is authenticated
  const session = await auth.api.getSession({ headers: await headers() })
  
  if (session?.user && process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      sessions = await getMyGameSessions()
    } catch (error) {
      console.error("Failed to load game sessions for lobby:", error)
    }
  }

  return <HomePageClient initialSessions={sessions} isAuthenticated={!!session?.user} />
}
