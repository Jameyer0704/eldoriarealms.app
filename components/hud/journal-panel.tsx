"use client"

import { placeLabel } from "@/lib/game/place-label"
import { useEffect, useId, useRef, useState } from "react"
import { toast } from "sonner"
import type { ChapterRecap } from "@/lib/game/chapter-recap"
import type { StoryMemory } from "@/lib/game/story-memory"
import { ChapterRecapCard } from "@/components/game/chapter-recap-card"
import { useCourtProgress } from "@/components/game/court-progress"
import { buildReaderJournal } from "@/lib/game/adventure-journal"
import { VoyageLog } from "@/components/game/voyage-log"
import { buildChapterTimeline, type ChapterTimelineMessage } from "@/lib/game/chapter-timeline"
import { matchGameShortcut } from "@/lib/game/keyboard-shortcuts"
import { ChapterTimeline } from "@/components/hud/chapter-timeline"
import { PlacesEmpty, ChoicesEmpty } from "@/components/empty-states"
import { ChevronDown } from "lucide-react"
import { QuestPath } from "@/components/game/quest-path"
import { JournalQuests, JournalTabs, type JournalTabId } from "@/components/journal"
import { RumourList } from "@/components/journal/rumour-list"
import { BeatList } from "@/components/journal/beat-list"
import { buildQuestJournalView } from "@/lib/game/adventure-journal"
import { CompanionsPanel } from "@/components/hud/companions-panel"
import journalStyles from "@/components/journal/journal.module.css"
import styles from "./reader-ledger.module.css"
import { Button } from "@/components/ui/button"
import { toggleStoryBookmark } from "@/app/actions/bookmark-actions"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import { quoteShareState } from "@/lib/game/quote-share"
import { QuoteShareCard } from "@/components/growth/quote-share-card"
import { TranscriptSearchPanel } from "@/components/game/transcript-search-panel"
import type { TranscriptSearchMessage } from "@/lib/game/transcript-search"
import { PinnedFactsPanel } from "@/components/hud/pinned-facts-panel"
import { PlayerNotesPanel } from "@/components/hud/player-notes-panel"
import type { PinnedFact } from "@/lib/game/pinned-facts"
import { reactionIds } from "@/lib/game/turn-reactions"

export function JournalPanel({
  memory,
  recap,
  sessionId,
  onBookmarksChange,
  transcriptMessages,
  timelineMessages,
  bookmarkedIds,
  currentPlayerId,
  onJumpToMessage,
  canEditPinnedFacts,
  onPinnedFactsChange,
  canEditPlayerNotes,
  onPlayerNotesChange,
  canReact,
  searchRequest,
  onOpenStorybook,
  onOpenMap,
  journalTabRequest,
  journalTabNonce = 0,
}: {
  memory: StoryMemory | null
  recap: ChapterRecap
  sessionId?: string
  onBookmarksChange?: (bookmarks: StoryBookmark[]) => void
  transcriptMessages?: readonly TranscriptSearchMessage[]
  timelineMessages?: readonly ChapterTimelineMessage[]
  bookmarkedIds?: readonly string[]
  currentPlayerId?: string
  onJumpToMessage?: (messageId: string) => void
  canEditPinnedFacts?: boolean
  onPinnedFactsChange?: (facts: PinnedFact[]) => void
  canEditPlayerNotes?: boolean
  onPlayerNotesChange?: (notes: string | null) => void
  canReact?: boolean
  searchRequest?: number
  onOpenStorybook?: () => void
  /** Places empty-state CTA — opens the world map */
  onOpenMap?: () => void
  journalTabRequest?: JournalTabId | null
  journalTabNonce?: number
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const journal = buildReaderJournal(memory, useCourtProgress())
  const here = placeLabel(memory?.scene?.where?.trim() ?? "")
  const toolsId = useId()
  const searchButton = useRef<HTMLButtonElement>(null)
  const [reading, setReading] = useState<"tools" | "recap" | "search" | "chapters" | "saved" | null>(null)
  const questView = buildQuestJournalView(memory)
  const questCards = [
    ...questView.main,
    ...questView.romance,
    ...questView.faction,
    ...questView.world,
    ...questView.completed,
  ]
  const pathMemory =
    memory && (memory.quests?.length ?? 0) === 0 && questCards.length > 0
      ? {
          ...memory,
          quests: questCards.map((card) => ({
            id: card.questId,
            title: card.title,
            kind: card.kind === "main" ? ("main" as const) : ("side" as const),
            status: card.status,
            objectives: card.steps.map((step) => ({
              id: step.id,
              text: step.journalText,
              done: step.state === "done",
            })),
            reward: "",
          })),
        }
      : memory
  const pathQuests = pathMemory ? buildReaderJournal(pathMemory).quests : journal.quests
  const searchOpen = reading === "search"
  const canSearch = Boolean(transcriptMessages && onJumpToMessage && currentPlayerId)
  const timeline = reading === "chapters" ? buildChapterTimeline({
    messages: timelineMessages ?? [],
    storyMemory: memory,
    bookmarks: memory?.bookmarks ?? [],
    reactions: canReact ? memory?.turnReactions : undefined,
  }) : null
  const saved = memory?.bookmarks ?? []
  const [shareTarget, setShareTarget] = useState<StoryBookmark | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)

  useEffect(() => {
    if (searchRequest && canSearch) setReading("search")
  }, [searchRequest, canSearch])

  useEffect(() => {
    if (!searchOpen) return
    const frame = window.requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLInputElement>("[data-story-search='true']")?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [searchOpen])

  useEffect(() => {
    if (!searchOpen) return
    const onKey = (event: KeyboardEvent) => {
      const shortcut = matchGameShortcut({
        key: event.key,
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        isComposing: event.isComposing,
        repeat: event.repeat,
        searchOpen: true,
      })
      if (shortcut?.id !== "dismiss") return
      event.preventDefault()
      event.stopPropagation()
      setReading("tools")
      searchButton.current?.focus()
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [searchOpen])

  function openShare(row: StoryBookmark) {
    setShareTarget(row)
    setShareOpen(true)
  }

  async function removeBookmark(row: StoryBookmark) {
    if (!sessionId || !onBookmarksChange) return
    setPendingId(row.eventId)
    try {
      const result = await toggleStoryBookmark(sessionId, row.eventId)
      if (!result.ok) {
        if (result.code === "FORBIDDEN") toast.message("Only people in this adventure can save a page.")
        else toast.message("Could not remove that page.")
        return
      }
      onBookmarksChange(result.bookmarks)
      toast.success("Removed")
    } catch {
      toast.message("Could not remove that page.")
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div ref={rootRef} className={`${styles.ledger} ${styles.journal} min-w-0 max-w-full overflow-x-hidden`}>
      <QuoteShareCard bookmark={shareTarget} open={shareOpen} onOpenChange={setShareOpen} />
      <div className="px-3 py-2 border-b border-border space-y-2">
        <div className={styles.heading}>
          <div>
            <h3>Journal</h3>
            {saved.length > 0 && <span className={styles.gold}>{saved.length} saved</span>}
          </div>
          <button
            type="button"
            className={styles.readingTools}
            aria-controls={toolsId}
            aria-expanded={reading !== null}
            onClick={() => setReading(reading ? null : "tools")}
          >
            Reading tools <ChevronDown size={16} aria-hidden />
          </button>
        </div>
        <div id={toolsId} hidden={!reading} className={styles.toolbar}>
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
            aria-expanded={reading === "recap"}
            onClick={() => setReading(reading === "recap" ? "tools" : "recap")}
          >
            Recap
          </button>
          {canSearch && <button
            ref={searchButton}
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
            aria-expanded={searchOpen}
            aria-label="Search story"
            onClick={() => setReading(searchOpen ? "tools" : "search")}
          >
            Search
          </button>}
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
            aria-expanded={reading === "chapters"}
            onClick={() => setReading(reading === "chapters" ? "tools" : "chapters")}
          >
            Chapters
          </button>
          {onOpenStorybook ? (
            <button
              type="button"
              className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
              onClick={onOpenStorybook}
            >
              Read as Book
            </button>
          ) : null}
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
            aria-expanded={reading === "saved"}
            onClick={() => setReading(reading === "saved" ? "tools" : "saved")}
          >
            Saved
          </button>
        </div>
        {reading === "recap" ? <ChapterRecapCard recap={recap} /> : null}
        {timeline ? (
          <ChapterTimeline timeline={timeline} onJumpToMessage={onJumpToMessage} />
        ) : null}
        {reading === "saved" ? (
          <div className="space-y-2 max-h-72 overflow-y-auto overscroll-contain">
            {saved.length === 0 ? (
              <p className="text-xs text-muted-foreground">Tap the bookmark on a story page to keep it here.</p>
            ) : (
              saved.map((row) => {
                const canAct = Boolean(sessionId && onBookmarksChange)
                const visibility = quoteShareState({ contentMode: row.contentMode, excerpt: row.excerpt })
                const savedLabel = !Number.isNaN(Date.parse(row.savedAt))
                  ? new Date(row.savedAt).toLocaleDateString([], { month: "short", day: "numeric" })
                  : null
                return (
                  <div key={row.eventId} className="rounded-lg border border-border/60 px-2.5 py-2 space-y-2">
                    <p className="text-sm break-words">{row.excerpt}</p>
                    {row.scene ? (
                      <p className="text-xs text-muted-foreground break-words">{row.scene}</p>
                    ) : null}
                    {savedLabel ? <p className="text-xs text-muted-foreground">{savedLabel}</p> : null}
                    {canAct ? (
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-11 w-full text-base"
                          onClick={() => openShare(row)}
                        >
                          {visibility === "private" ? "View" : "Share"}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          className="min-h-11 w-full text-base"
                          disabled={pendingId === row.eventId}
                          onClick={() => void removeBookmark(row)}
                        >
                          Remove
                        </Button>
                      </div>
                    ) : null}
                  </div>
                )
              })
            )}
          </div>
        ) : null}
        {searchOpen && transcriptMessages && onJumpToMessage && currentPlayerId ? (
          <TranscriptSearchPanel
            messages={transcriptMessages}
            bookmarkedIds={bookmarkedIds ?? []}
            reactedIds={canReact ? reactionIds(memory?.turnReactions) : []}
            showReactedFilter={Boolean(canReact)}
            currentPlayerId={currentPlayerId}
            onJump={onJumpToMessage}
          />
        ) : null}
      </div>
      {/* Journal section tabs: grid-cols-4 at 390px */}
      <JournalTabs
        requestTab={journalTabRequest}
        requestNonce={journalTabNonce}
        quests={
          <div id="journal-quests" className="space-y-2">
            {journal.voyage && <VoyageLog voyage={journal.voyage} />}
            <JournalQuests memory={memory} />
            <QuestPath memory={pathMemory} quests={pathQuests} />
          </div>
        }
        bonds={
          <>
            {journal.people.length === 0 ? (
              <p className={journalStyles.bondsEmpty}>No one has taken your measure yet.</p>
            ) : null}
            <CompanionsPanel memory={memory} />
            {journal.voyage && (
              <section aria-label="Voyage witnesses" className="mt-3 space-y-2">
                <h3 className="font-display text-lg text-primary">Voyage witnesses</h3>
                <ul className="space-y-2 text-sm">
                  {journal.voyage.people.map(person => (
                    <li key={person.name} className="break-words">
                      <strong>{person.name}</strong> · {person.role}
                      <p>{placeLabel(person.whereabouts)}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        }
        places={
          <>
            {journal.places.length === 0 ? (
              <PlacesEmpty onOpenMap={onOpenMap} />
            ) : (
              <div className={journalStyles.placesList}>
                {journal.places.map((pl) => (
                  <span
                    key={pl.name}
                    aria-current={pl.name === here ? "location" : undefined}
                    className={journalStyles.placeChip}
                  >
                    {pl.name === here ? "Here · " : ""}
                    {pl.name}
                  </span>
                ))}
              </div>
            )}
            <RumourList rumours={questView.rumours} />
          </>
        }
        choices={
          <>
            {journal.decisions.length === 0 && questView.storyBeats.length === 0 ? (
              <ChoicesEmpty />
            ) : (
              <>
                <p className={journalStyles.choicesHeading}>Your choices</p>
                {journal.decisions.length === 0 ? null : (
                  <ul>
                    {journal.decisions.map((d, i) => (
                      <li
                        key={`${i}-${d.text.slice(0, 24)}`}
                        className={journalStyles.choiceItem}
                      >
                        {d.text}
                      </li>
                    ))}
                  </ul>
                )}
                <BeatList beats={questView.storyBeats} />
              </>
            )}
          </>
        }
      />
      <PinnedFactsPanel
        facts={memory?.pinnedFacts ?? []}
        canEdit={Boolean(canEditPinnedFacts)}
        sessionId={sessionId}
        onChange={onPinnedFactsChange}
      />
      <PlayerNotesPanel
        notes={memory?.playerNotes ?? ""}
        sessionId={sessionId}
        canEdit={Boolean(canEditPlayerNotes)}
        onChange={onPlayerNotesChange}
      />
    </div>
  )
}
