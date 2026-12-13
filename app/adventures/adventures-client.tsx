"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CampaignLibrary } from "@/components/game/campaign-library"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import { readAdventurePins, toggleAdventurePin } from "@/lib/game/adventures-filter"

export function AdventuresClient({ initialCards }: { initialCards: CampaignLibraryCard[] }) {
  const [pins, setPins] = useState<string[]>([])

  useEffect(() => {
    setPins(readAdventurePins(window.localStorage))
  }, [])

  const togglePin = (sessionId: string) => {
    setPins(toggleAdventurePin(window.localStorage, sessionId))
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-lg min-w-0 space-y-4">
        <Link href="/" className="inline-flex min-h-[44px] items-center text-base text-primary">
          Lobby
        </Link>
        <CampaignLibrary
          variant="library"
          initialCards={initialCards}
          pinnedIds={pins}
          onTogglePin={togglePin}
        />
      </div>
    </div>
  )
}