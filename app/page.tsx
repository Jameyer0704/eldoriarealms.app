import { isDevHarnessEnabled } from "@/lib/dev-harness/gate"
import { getAuthSession } from "@/lib/auth"
import { hasValidGuestAcceptCookie } from "@/lib/auth/guest-session"
import { getUserLegalAcceptanceStatus } from "@/lib/legal/acceptance"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { listCampaignLibrary } from "./actions/campaign-library-actions"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import { HomePageClient } from "@/components/home-page-client"
import { loadLobbyRecap } from "@/app/actions/retention-actions"
import {
  HOME_H1,
  POSITIONING_LINE,
  SHARE_SITE_NAME,
  publicPageMetadata,
  siteOriginFromEnv,
} from "@/lib/seo/public-routes"
import { chronicleForInstant } from "@/lib/game/daily-chronicle"
import { lobbyPlanTeaserRows } from "@/lib/billing/plans"
import { ExploreEldoria } from "@/components/marketing/explore-eldoria"
import landingHome from "@/components/marketing/landing-home.module.css"
import {
  homepageVideoGameJsonLd,
  organizationJsonLd,
  serializeJsonLd,
  websiteJsonLd,
} from "@/lib/seo/json-ld"

export const dynamic = "force-dynamic"
export const revalidate = 0

export const metadata = publicPageMetadata({
  title: POSITIONING_LINE,
  path: "/",
  description: POSITIONING_LINE,
  image: true,
})

export default async function Home() {
  let libraryFailed = false
  let campaigns: CampaignLibraryCard[] = []
  let authSession = null
  try {
    authSession = await getAuthSession()
  } catch {
    authSession = null
  }
  const signedIn = Boolean(authSession?.user?.id)

  const guestReady = !signedIn && (await hasValidGuestAcceptCookie())
  if ((signedIn || guestReady) && (process.env.DATABASE_URL || isDevHarnessEnabled()) && process.env.SKIP_DATABASE !== "1") {
    try {
      campaigns = await listCampaignLibrary()
    } catch (error) {
      libraryFailed = true
      console.error("Failed to load campaign library:", error)
    }
  }

  let legalStatus: LegalAcceptanceStatus = "unavailable"
  try {
    if (authSession?.user?.id) {
      legalStatus = await getUserLegalAcceptanceStatus(authSession.user.id)
    }
  } catch {
    legalStatus = "unavailable"
  }

  const activeCampaign = campaigns.find((c) => !c.archivedAt && c.status !== "finished")
  let recap = null
  if ((process.env.DATABASE_URL || isDevHarnessEnabled()) && process.env.SKIP_DATABASE !== "1") {
    try {
      recap = await loadLobbyRecap(activeCampaign?.sessionId ?? null)
    } catch {
      recap = null
    }
  }

  const chronicle = chronicleForInstant(new Date())
  const pricingTeaserPlans = lobbyPlanTeaserRows()
  const origin = siteOriginFromEnv()
  const graph = [
    websiteJsonLd({ origin, name: SHARE_SITE_NAME, description: POSITIONING_LINE }),
    organizationJsonLd({ origin }),
    homepageVideoGameJsonLd({
      origin,
      name: SHARE_SITE_NAME,
      description: `${HOME_H1}.`,
    }),
  ]

  return (
    <div className={landingHome.home}>
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <HomePageClient
        initialCampaigns={campaigns}
        libraryFailed={libraryFailed}
        legalStatus={legalStatus}
        recap={recap}
        chronicle={chronicle}
        signedIn={signedIn}
        guestReady={guestReady}
        pricingTeaserPlans={pricingTeaserPlans}
      />
      <ExploreEldoria />
    </div>
  )
}
