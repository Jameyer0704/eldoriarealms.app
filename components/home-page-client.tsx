"use client"

import { Suspense } from "react"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { GameLobby } from "@/components/game-lobby"
import type { LobbyRecap } from "@/app/actions/retention-actions"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import type { DailyChronicleView } from "@/lib/game/daily-chronicle"
import type { LobbyPlanTeaserRow } from "@/lib/billing/plans"

interface HomePageClientProps {
  libraryFailed: boolean
  initialCampaigns: CampaignLibraryCard[]
  legalStatus: LegalAcceptanceStatus
  recap: LobbyRecap | null
  chronicle: DailyChronicleView
  signedIn: boolean
  guestReady?: boolean
  pricingTeaserPlans: LobbyPlanTeaserRow[]
}

export function HomePageClient({
  libraryFailed,
  initialCampaigns,
  legalStatus,
  recap,
  chronicle,
  signedIn,
  guestReady = false,
  pricingTeaserPlans,
}: HomePageClientProps) {
  return (
    <Suspense fallback={null}>
      <GameLobby
        key={JSON.stringify(initialCampaigns)}
        libraryFailed={libraryFailed}
        initialCampaigns={initialCampaigns}
        legalStatus={legalStatus}
        recap={recap}
        chronicle={chronicle}
        signedIn={signedIn}
        guestReady={guestReady}
        pricingTeaserPlans={pricingTeaserPlans}
      />
    </Suspense>
  )
}