"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import type { GameSession } from "@/lib/types"
import { GameLobby } from "@/components/game-lobby"
import { Onboarding } from "@/components/onboarding"
import { getAllStoredSessions } from "@/lib/storage"

interface HomePageClientProps {
  initialSessions: GameSession[]
  isAuthenticated?: boolean
}

const ONBOARDING_COMPLETE_KEY = "eldoria_onboarding_complete"

export function HomePageClient({ initialSessions, isAuthenticated }: HomePageClientProps) {
  const router = useRouter()
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // For authenticated users, skip straight to lobby
    if (isAuthenticated) {
      setIsLoading(false)
      return
    }
    
    // Check if user has completed onboarding before
    const hasCompletedOnboarding = localStorage.getItem(ONBOARDING_COMPLETE_KEY)
    const hasStoredSessions = getAllStoredSessions().length > 0
    
    // Show onboarding for first-time users who have no saved games
    if (!hasCompletedOnboarding && !hasStoredSessions) {
      setShowOnboarding(true)
    }
    
    setIsLoading(false)
  }, [isAuthenticated])

  const handleOnboardingComplete = (sessionId: string, playerToken: string) => {
    // Mark onboarding as complete
    localStorage.setItem(ONBOARDING_COMPLETE_KEY, "true")
    
    // Navigate to the game
    router.push(`/game/${sessionId}?token=${playerToken}`)
  }

  const handleSkipOnboarding = () => {
    localStorage.setItem(ONBOARDING_COMPLETE_KEY, "true")
    setShowOnboarding(false)
  }

  // Show loading state briefly to prevent flash
  if (isLoading) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Loading Eldoria...</p>
        </div>
      </div>
    )
  }

  // Show onboarding for first-time users
  if (showOnboarding) {
    return (
      <Onboarding 
        onComplete={handleOnboardingComplete}
        onSkip={handleSkipOnboarding}
      />
    )
  }

  // Show regular lobby for returning users
  return <GameLobby initialSessions={initialSessions} />
}
