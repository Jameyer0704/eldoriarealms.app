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
}

export function HomePageClient({ initialCampaigns, legalStatus, recap, chronicle }: HomePageClientProps) {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsLoading(false)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] overflow-x-hidden bg-background flex flex-col">
        <div className="aspect-[5/4] sm:aspect-[21/9] max-h-[46vh] bg-muted/50 animate-pulse" />
        <div className="flex-1 max-w-lg mx-auto w-full px-4 py-8 space-y-4">
          <div className="h-12 rounded-lg bg-muted/40 animate-pulse" />
          <div className="h-28 rounded-xl bg-muted/30 animate-pulse" />
          <div className="h-12 rounded-lg bg-primary/10 animate-pulse" />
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
      />
    </Suspense>
  )
}