"use client"

import { useEffect, useRef, useState } from "react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CheckCircle2, Circle } from "lucide-react"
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
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const journal = buildReaderJournal(memory, useCourtProgress())
  const timeline = buildChapterTimeline({
    messages: timelineMessages ?? [],
    storyMemory: memory,
    bookmarks: memory?.bookmarks ?? [],
    reactions: canReact ? memory?.turnReactions : undefined,
  })
  const saved = memory?.bookmarks ?? []
  const [shareTarget, setShareTarget] = useState<StoryBookmark | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [recapOpen, setRecapOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [chaptersOpen, setChaptersOpen] = useState(false)

  useEffect(() => {
    if (!searchRequest) return
    setSearchOpen(true)
  }, [searchRequest])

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
      setSearchOpen(false)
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
          <h3>Journal</h3>
          {saved.length > 0 && <span className={styles.gold}>{saved.length} saved</span>}
        </div>
        <div className={`${styles.toolbar} grid grid-cols-2 gap-2`}>
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
            aria-expanded={recapOpen}
            onClick={() => setRecapOpen((open) => !open)}
          >
            Recap
          </button>
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
            aria-expanded={searchOpen}
            aria-label="Search story"
            onClick={() => setSearchOpen((open) => !open)}
          >
            Search
          </button>
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
            aria-expanded={chaptersOpen}
            onClick={() => setChaptersOpen((open) => !open)}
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
        </div>
        {recapOpen ? <ChapterRecapCard recap={recap} /> : null}
        {chaptersOpen ? (
          <ChapterTimeline timeline={timeline} onJumpToMessage={onJumpToMessage} />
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
      <Tabs defaultValue="quests" className={`${styles.tabs} min-w-0 max-w-full overflow-x-hidden`}>
        <TabsList aria-label="Journal sections" className="grid w-full grid-cols-4 h-auto min-h-11 p-1 gap-1 rounded-none border-0 bg-muted/30">
          <TabsTrigger value="quests" className="min-h-11 min-w-0 px-1 text-xs">
            Quests
          </TabsTrigger>
          <TabsTrigger value="people" className="min-h-11 min-w-0 px-1 text-xs">
            People
          </TabsTrigger>
          <TabsTrigger value="world" className="min-h-11 min-w-0 px-1 text-xs">
            World
          </TabsTrigger>
          <TabsTrigger value="saved" className="min-h-11 min-w-0 px-1 text-xs">
            Saved
          </TabsTrigger>
        </TabsList>
        <TabsContent value="quests" className="m-0 px-3 pb-3 pt-2 space-y-2">
          {journal.voyage && <VoyageLog voyage={journal.voyage} />}
          {journal.quests.length === 0 && !journal.voyage ? (
            <p className={styles.empty}>No quests yet. Explore a place or talk to someone to find a lead.</p>
          ) : (
            journal.quests.map((q) => (
              <article key={q.id} className={styles.entry} data-active={q.status === "active"}>
                <div className={styles.kicker}>
                  {q.status === "active" ? "Active" : "Complete"} · {q.kind === "main" ? "Main" : "Side"}
                </div>
                <h4>{q.title}</h4>
                <p className={styles.objective} data-done={q.objectiveDone}>
                  {q.objectiveDone ? <CheckCircle2 aria-hidden size={16} /> : <Circle aria-hidden size={16} />}
                  <span className="sr-only">{q.objectiveDone ? "Done" : "Objective"}</span>
                  <span>{q.objective}</span>
                </p>
              </article>
            ))
          )}
        </TabsContent>
        <TabsContent value="people" className="m-0 px-3 pb-3 pt-2 space-y-2 max-h-72 overflow-y-auto overscroll-contain">
          {journal.people.length === 0 ? (
            <p className="text-xs text-muted-foreground">People you meet will be remembered here.</p>
          ) : (
            journal.people.map((p) => (
              <div key={p.id} className="rounded-lg border border-border/60 px-2.5 py-2">
                <p className="text-sm font-medium break-words">{p.name}</p>
                <p className="text-xs text-muted-foreground break-words">{p.role}</p>
                <p className="text-xs text-foreground/80 break-words mt-0.5">
                  {p.detail}
                  {p.factionName ? ` · ${p.factionName}` : ""}
                </p>
              </div>
            ))
          )}
        </TabsContent>
        <TabsContent value="world" className="m-0 px-3 pb-3 pt-2 space-y-3 max-h-72 overflow-y-auto overscroll-contain">
          {journal.places.length === 0 && journal.decisions.length === 0 ? (
            <p className="text-xs text-muted-foreground">Places and choices show up as you travel.</p>
          ) : (
            <>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">Places</p>
                {journal.places.length === 0 ? (
                  <p className="text-xs text-muted-foreground">—</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {journal.places.map((pl) => (
                      <span
                        key={pl.name}
                        className="inline-flex max-w-full break-words rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs"
                      >
                        {pl.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">So far</p>
                {journal.decisions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Choices you make will be remembered here.</p>
                ) : (
                  <ul className="space-y-1">
                    {journal.decisions.map((d, i) => (
                      <li key={`${i}-${d.text.slice(0, 24)}`} className="text-xs text-muted-foreground break-words">
                        {d.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </TabsContent>
        <TabsContent value="saved" className="m-0 px-3 pb-3 pt-2 space-y-2 max-h-72 overflow-y-auto overscroll-contain">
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
        </TabsContent>
      </Tabs>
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
