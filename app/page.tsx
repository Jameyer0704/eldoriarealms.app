import { getAuthSession } from "@/lib/auth"
import { getUserLegalAcceptanceStatus } from "@/lib/legal/acceptance"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { getMyGameSessions } from "./actions/game-actions"
import { HomePageClient } from "@/components/home-page-client"
import { loadLobbyRecap } from "@/app/actions/retention-actions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const dynamic = "force-dynamic"
export const revalidate = 0

export const metadata = publicPageMetadata({
  title: "Eldoria: Living Realms",
  path: "/",
})

export default async function Home() {
  const sessions = []

  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      const dbSessions = await getMyGameSessions()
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

  const activeSession = sessions.find((s) => s.status !== "finished")
  let recap = null
  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      recap = await loadLobbyRecap(activeSession?.id ?? null)
    } catch {
      recap = null
    }
  }

  return (
    <HomePageClient initialSessions={sessions} legalStatus={legalStatus} recap={recap} />
  )
}