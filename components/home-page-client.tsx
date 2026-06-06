"use client"

import { useState, useEffect } from "react"
import type { GameSession } from "@/lib/types"
import { GameLobby } from "@/components/game-lobby"
import { Onboarding } from "@/components/onboarding"

interface HomePageClientProps {
  initialSessions: GameSession[]
}

const ONBOARDING_COMPLETE_KEY = "eldoria_onboarding_complete"

export function HomePageClient({ initialSessions }: HomePageClientProps) {
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const hasCompletedOnboarding = localStorage.getItem(ONBOARDING_COMPLETE_KEY)
    if (!hasCompletedOnboarding) {
      setShowOnboarding(true)
    }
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
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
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
      onShowTutorial={() => setShowOnboarding(true)}
    />
  )
}
