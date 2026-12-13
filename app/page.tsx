import { getAuthSession } from "@/lib/auth"
import { getUserLegalAcceptanceStatus } from "@/lib/legal/acceptance"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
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

  let legalStatus: LegalAcceptanceStatus = "unavailable"
  try {
    const authSession = await getAuthSession()
    if (authSession?.user?.id) {
      legalStatus = await getUserLegalAcceptanceStatus(authSession.user.id)
    }
  } catch {
    legalStatus = "unavailable"
  }

  return <HomePageClient initialSessions={sessions} legalStatus={legalStatus} />
}
