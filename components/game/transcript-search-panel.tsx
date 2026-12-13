"use client"

import { useMemo, useState } from "react"
import {
  TRANSCRIPT_FILTERS,
  searchTranscript,
  type TranscriptFilter,
  type TranscriptSearchMessage,
} from "@/lib/game/transcript-search"

export function TranscriptSearchPanel({
  messages,
  bookmarkedIds,
  reactedIds,
  showReactedFilter = false,
  currentPlayerId,
  onJump,
}: {
  messages: readonly TranscriptSearchMessage[]
  bookmarkedIds: readonly string[]
  reactedIds?: readonly string[]
  showReactedFilter?: boolean
  currentPlayerId: string
  onJump: (messageId: string) => void
}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<TranscriptFilter>("all")
  const effectiveFilter = !showReactedFilter && filter === "reacted" ? "all" : filter
  const chips = TRANSCRIPT_FILTERS.filter((chip) => chip.id !== "reacted" || showReactedFilter)

  const result = useMemo(
    () =>
      searchTranscript({
        messages,
        query,
        filter: effectiveFilter,
        currentPlayerId,
        bookmarkedIds,
        reactedIds: showReactedFilter ? reactedIds : [],
      }),
    [messages, query, effectiveFilter, currentPlayerId, bookmarkedIds, reactedIds, showReactedFilter],
  )

  const trimmed = query.trim()
  let countLabel = "Type to search this story"
  if (trimmed) {
    if (result.hits.length === 0) countLabel = "No matches"
    else if (result.truncated) countLabel = `${result.hits.length} recent matches`
    else if (result.hits.length === 1) countLabel = "1 match"
    else countLabel = `${result.hits.length} matches`
  }

  return (
    <div className="min-w-0 max-w-full space-y-2 overflow-x-hidden">
      <div className="flex min-w-0 max-w-full items-center gap-2 overflow-x-hidden">
        <input
          type="text"
          data-story-search="true"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-[44px] w-full min-w-0 rounded-md border border-border bg-background px-3 text-base"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Search story"
          placeholder="Search this story…"
        />
        {trimmed ? (
          <button
            type="button"
            className="min-h-[44px] min-w-[44px] shrink-0 rounded-md border border-border text-base"
            aria-label="Clear search"
            onClick={() => setQuery("")}
          >
            ×
          </button>
        ) : null}
      </div>

      {/* Filter chips: All, Narration, My Actions, Dice Rolls, Bookmarked */}
      <div
        className="flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden"
        role="group"
        aria-label="Filter story search"
      >
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            aria-pressed={effectiveFilter === chip.id}
            className="min-h-[44px] rounded-full border border-border px-3 text-base"
            onClick={() => setFilter(chip.id)}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {countLabel}
      </p>

      <ul className="max-h-48 space-y-1 overflow-y-auto overscroll-contain">
        {result.hits.map((hit) => (
          <li key={hit.messageId}>
            <button
              type="button"
              className="min-h-[44px] w-full min-w-0 break-words rounded-md border border-border/60 px-2 py-1.5 text-left text-base"
              onClick={() => onJump(hit.messageId)}
            >
              <span>{hit.snippet.before}</span>
              <mark className="bg-primary/20">{hit.snippet.match}</mark>
              <span>{hit.snippet.after}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}