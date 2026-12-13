"use client"

import { useState, useEffect } from "react"
import type { GameSession } from "@/lib/types"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { GameLobby } from "@/components/game-lobby"
import { Onboarding } from "@/components/onboarding"

interface HomePageClientProps {
  initialSessions: GameSession[]
  legalStatus: LegalAcceptanceStatus
}

const ONBOARDING_COMPLETE_KEY = "eldoria_onboarding_complete"

export function HomePageClient({ initialSessions, legalStatus }: HomePageClientProps) {
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Skip the tutorial gate — players can open it from the lobby when they want.
    setIsLoading(false)
  }, [])

  const handleOnboardingComplete = () => {
    localStorage.setItem(ONBOARDING_COMPLETE_KEY, "true")
    setShowOnboarding(false)
  }

  const handleSkipOnboarding = () => {
    localStorage.setItem(ONBOARDING_COMPLETE_KEY, "true")
    setShowOnboarding(false)
  }

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-background flex flex-col">
        <div className="aspect-[5/4] sm:aspect-[21/9] max-h-[46vh] bg-muted/50 animate-pulse" />
        <div className="flex-1 max-w-lg mx-auto w-full px-4 py-8 space-y-4">
          <div className="h-12 rounded-lg bg-muted/40 animate-pulse" />
          <div className="h-28 rounded-xl bg-muted/30 animate-pulse" />
          <div className="h-12 rounded-lg bg-primary/10 animate-pulse" />
        </div>
      </div>
    )
  }

  if (showOnboarding) {
    return (
      <Onboarding 
        onComplete={handleOnboardingComplete}
        onSkip={handleSkipOnboarding}
      />
    )
  }

  return (
    <GameLobby
      initialSessions={initialSessions}
      legalStatus={legalStatus}
      onShowTutorial={() => setShowOnboarding(true)}
    />
  )
}
