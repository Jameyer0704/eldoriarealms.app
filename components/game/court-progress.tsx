"use client"

import { createContext, useContext, useMemo, type ReactNode } from "react"
import type { GameEvent } from "@/lib/types"
import type { TideSave } from "@/lib/game/tideglass"
import { courtPostscript, type CourtPostscript } from "@/lib/game/court-postscript"

const Progress = createContext<CourtPostscript>(undefined)

// Share one replay across the action sheet, private journal and inventory.
// The provider belongs to a single game board and has no storage of its own.
export function CourtProgress({
  save,
  events,
  playerId,
  hero,
  children,
}: {
  save?: TideSave
  events: GameEvent[]
  playerId: string
  hero: string | null
  children: ReactNode
}) {
  const note = useMemo(
    () => save && courtPostscript(save, events, playerId, hero),
    [save, events, playerId, hero],
  )
  return <Progress.Provider value={note}>{children}</Progress.Provider>
}

export const useCourtProgress = () => useContext(Progress)
