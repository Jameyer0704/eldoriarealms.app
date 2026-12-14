"use client"

import { useEffect, useState } from "react"
import { CampaignLibrary } from "@/components/game/campaign-library"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import {
  readAdventurePins,
  toggleAdventurePin,
  type AdventureFilter,
  type AdventureSort,
} from "@/lib/game/adventures-filter"
import { PageFrame } from "@/components/ui/page-frame"
import { DisclosureSheet } from "@/components/ui/disclosure-sheet"
import { AdventuresToolbar } from "@/components/game/adventures-toolbar"
import { QuietLink } from "@/components/ui/quiet-link"

export function AdventuresClient({ initialCards }: { initialCards: CampaignLibraryCard[] }) {
  const [pins, setPins] = useState<string[]>([])
  const [query, setQuery] = useState("")
  const [adventureFilter, setAdventureFilter] = useState<AdventureFilter>("all")
  const [adventureSort, setAdventureSort] = useState<AdventureSort>("recent")
  const [filterOpen, setFilterOpen] = useState(false)

  useEffect(() => {
    setPins(readAdventurePins(window.localStorage))
  }, [])

  const togglePin = (sessionId: string) => {
    setPins(toggleAdventurePin(window.localStorage, sessionId))
  }

  const showClearToolbar = query.trim().length > 0 || adventureFilter !== "all" || adventureSort !== "recent"

  const clearToolbar = () => {
    setQuery("")
    setAdventureFilter("all")
    setAdventureSort("recent")
  }

  return (
    <PageFrame width="prose">
      <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden">
        <QuietLink href="/">Lobby</QuietLink>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <h1 className="font-display text-xl tracking-wide">My Adventures</h1>
          <DisclosureSheet trigger="Filter" title="Filter adventures" open={filterOpen} onOpenChange={setFilterOpen}>
            <AdventuresToolbar
              query={query}
              filter={adventureFilter}
              sort={adventureSort}
              onQuery={setQuery}
              onFilter={setAdventureFilter}
              onSort={setAdventureSort}
              onClear={clearToolbar}
              showClear={showClearToolbar}
            />
          </DisclosureSheet>
        </div>
        <CampaignLibrary
          variant="library"
          initialCards={initialCards}
          pinnedIds={pins}
          onTogglePin={togglePin}
          hideAdventuresToolbar
          adventureQuery={query}
          adventureFilter={adventureFilter}
          adventureSort={adventureSort}
          onAdventureQuery={setQuery}
          onAdventureFilter={setAdventureFilter}
          onAdventureSort={setAdventureSort}
        />
      </div>
    </PageFrame>
  )
}