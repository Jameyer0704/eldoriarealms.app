"use client"

import { ReplyControls } from "@/components/game/command-form"

import { placeLabel } from "@/lib/game/place-label"
import { createContext, useContext, useMemo, type ReactNode } from "react"
import { FinchPage } from "./glass-finch"
import type { GameEvent } from "@/lib/types"
import type { TideSave } from "@/lib/game/tideglass"
import type { CourtRecord } from "@/lib/game/court-record"
import { courtPostscript, savedPostscript, type CourtPostscript } from "@/lib/game/court-postscript"

const Progress = createContext<CourtPostscript>(undefined)
const SavedVoyage = createContext<TideSave | undefined>(undefined)
export const useTideSave = () => useContext(SavedVoyage)

// Share one replay across the action sheet, private journal and inventory.
// The provider belongs to a single game board and has no storage of its own.
export function CourtProgress({
  save,
  record,
  events,
  playerId,
  hero,
  children,
}: {
  save?: TideSave
  record?: CourtRecord
  events: GameEvent[]
  playerId: string
  hero: string | null
  children: ReactNode
}) {
  const note = useMemo(
    () =>
      save &&
      (record ? savedPostscript(save, record) : courtPostscript(save, events, playerId, hero)),
    [save, record, events, playerId, hero],
  )
  return <SavedVoyage.Provider value={save}>
    <Progress.Provider value={note}>{children}</Progress.Provider>
  </SavedVoyage.Provider>
}

export const useCourtProgress = () => useContext(Progress)

// A save may outlive its entire transcript. Do not re-run the opening or
// create a synthetic chat message. Resume from confirmed facts only.
export function CourtReturn({
  blocked,
  draft,
  onReturn,
}: {
  blocked: boolean
  draft: (prompt: string) => void
  onReturn: () => void
}) {
  const note = useCourtProgress()
  if (!note) return null
  const scene = note.crossing
  const route = scene?.route
  const morning = note.returnLetter
  const action = morning
    ? morning.answered
      ? undefined
      : morning.draft
    : route
      ? route.spend
      : scene
        ? undefined
        : note.draft
  return (
    <section aria-label="Saved court story" className="h-full overflow-y-auto p-5">
      <div className="mx-auto max-w-lg space-y-4">
        <p className="text-sm text-teal-200">Saved at court · {note.name}</p>
        <ReplyControls label="Court command">
          {note.finch && (morning?.answered || note.finch.chosen) && (
            <FinchPage
              quest={note.finch}
              blocked={blocked}
              draft={draft}
              onReturn={onReturn}
              expanded
            />
          )}
          <h2 className="font-display text-2xl text-amber-200">
            {route ? placeLabel(scene?.spent ? route.after : route.landmark) : note.heading}
          </h2>
          <p className="text-base leading-relaxed">
            {route ? (scene?.spent ? route.ending : route.outcome) : (scene?.lead ?? note.message)}
          </p>
          {route && (
            <p className="font-medium text-teal-200">
              {route.item} · {scene?.spent ? "Spent" : "In hand"}
            </p>
          )}
          {morning && <p>{morning.answered ? "Your morning reply was delivered." : morning.reply}</p>}
          {action && (
            <button
              type="button"
              disabled={blocked}
              data-reply="Preview next action"
              onClick={() => draft(action)}
              className="min-h-12 w-full rounded-xl border border-amber-200/50 p-3 text-left text-amber-100 focus-visible:outline-2 disabled:opacity-60"
            >
              <strong className="block">Preview next action</strong>
              {action}
            </button>
          )}
        </ReplyControls>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {scene && !route
            ? "Open the Tideglass journal to choose a crossing."
            : "Open the Tideglass journal for your letters and choices."}{" "}
          Your earlier conversation is unavailable.
        </p>
      </div>
    </section>
  )
}
