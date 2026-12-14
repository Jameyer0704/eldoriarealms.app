"use client"

import { useState, useEffect, Suspense } from "react"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { GameLobby } from "@/components/game-lobby"
import type { LobbyRecap } from "@/app/actions/retention-actions"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import type { DailyChronicleView } from "@/lib/game/daily-chronicle"

interface HomePageClientProps {
  initialCampaigns: CampaignLibraryCard[]
  legalStatus: LegalAcceptanceStatus
  recap: LobbyRecap | null
  chronicle: DailyChronicleView
  signedIn: boolean
}

export function HomePageClient({
  initialCampaigns,
  legalStatus,
  recap,
  chronicle,
  signedIn,
}: HomePageClientProps) {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsLoading(false)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] overflow-x-hidden bg-background flex flex-col">
        <div className="h-[26dvh] min-h-[156px] max-h-[200px] bg-muted/50 animate-pulse" />
        <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 space-y-4">
          <div className="max-w-xl mx-auto h-44 rounded-xl bg-muted/30 animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <Suspense fallback={null}>
      <GameLobby
        initialCampaigns={initialCampaigns}
        legalStatus={legalStatus}
        recap={recap}
        chronicle={chronicle}
        signedIn={signedIn}
      />
    </Suspense>
  )
}