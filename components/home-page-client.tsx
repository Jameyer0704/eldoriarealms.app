"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import type { GameSession } from "@/lib/types"
import { GameLobby } from "@/components/game-lobby"
import { Onboarding } from "@/components/onboarding"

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
    
    // Check if user has completed onboarding before (just for UI preference)
    const hasCompletedOnboarding = localStorage.getItem(ONBOARDING_COMPLETE_KEY)
    
    // Show onboarding for first-time unauthenticated users
    if (!hasCompletedOnboarding) {
      setShowOnboarding(true)
    }
    
    setIsLoading(false)
  }, [isAuthenticated])

  const handleOnboardingComplete = () => {
    // Mark onboarding as complete and redirect to sign-up
    localStorage.setItem(ONBOARDING_COMPLETE_KEY, "true")
    router.push("/sign-up")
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
  return <GameLobby initialSessions={initialSessions} isAuthenticated={isAuthenticated} />
}
