"use client"

import { placeLabel } from "@/lib/game/place-label"
import Image from "next/image"
import { HarborPortrait } from "@/components/character/harbor-sprite"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useMemo, useState } from "react"
import { leaveGameSession } from "@/app/actions/game-actions"
import {
  archiveCampaign,
  listCampaignLibrary,
  renameCampaign,
  restoreCampaign,
} from "@/app/actions/campaign-library-actions"
import { CachedArtImage } from "@/components/art/cached-art-image"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import { ADVENTURE_CONTINUE_LABEL, campaignCardDisplayTitle } from "@/lib/game/campaign-display"
import {
  filterAdventures,
  type AdventureFilter,
  type AdventureSort,
} from "@/lib/game/adventures-filter"
import { AdventuresToolbar } from "@/components/game/adventures-toolbar"
import { Check, Link2, Pin, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "sonner"

function statusLabel(status: CampaignLibraryCard["status"]): string {
  if (status === "waiting") return "Lobby"
  if (status === "paused") return "Paused"
  if (status === "finished") return "Completed"
  return "Active"
}

function AdventureCard({
  card,
  pendingId,
  renamingId,
  draftTitle,
  copiedInvite,
  onResume,
  onRenameStart,
  onRenameSave,
  onRenameCancel,
  onDraftChange,
  onArchive,
  onRestore,
  onDelete,
  onCopyInvite,
  showPin,
  pinned,
  onTogglePin,
  primary = false,
}: {
  card: CampaignLibraryCard
  pendingId: string | null
  renamingId: string | null
  draftTitle: string
  copiedInvite: string | null
  onResume: (card: CampaignLibraryCard) => void
  onRenameStart: (card: CampaignLibraryCard) => void
  onRenameSave: (sessionId: string) => void
  onRenameCancel: () => void
  onDraftChange: (value: string) => void
  onArchive: (sessionId: string) => void
  onRestore: (sessionId: string) => void
  onDelete: (sessionId: string) => void
  onCopyInvite: (sessionId: string) => void
  showPin?: boolean
  pinned?: boolean
  onTogglePin?: (sessionId: string) => void
  primary?: boolean
}) {
  const initial = card.characterName?.trim().charAt(0).toUpperCase() || "?"
  const alt = card.characterName?.trim() || "Hero"
  const isRenaming = renamingId === card.sessionId

  return (
    <article data-adventure-card className="min-w-0 overflow-hidden border-t border-primary/30 py-5 space-y-3">
      <div className="flex gap-3 min-w-0 items-start">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-full">
          {card.portraitUrl ? (
            <Image
              src={card.portraitUrl}
              alt={alt}
              fill
              sizes="48px"
              loading="lazy"
              unoptimized
              className="object-cover object-top"
            />
          ) : card.traveler ? (
            <div className="grid size-full place-items-center bg-[#18334a]">
              <HarborPortrait {...card.traveler} width={48} />
            </div>
          ) : card.portraitAssetKey ? (
            <CachedArtImage
              assetKey={card.portraitAssetKey}
              alt={alt}
              fill
              sizes="48px"
              framing="face"
              className="object-cover object-top"
            />
          ) : (
            <div
              className="flex size-full items-center justify-center bg-primary/15 text-sm font-medium text-primary"
              aria-hidden
            >
              {initial}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          {showPin && onTogglePin ? (
            <button
              type="button"
              className="float-right inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-base"
              aria-pressed={Boolean(pinned)}
              aria-label={pinned ? "Unpin adventure" : "Pin adventure"}
              onClick={() => onTogglePin(card.sessionId)}
            >
              <Pin className={`size-4 ${pinned ? "fill-primary text-primary" : ""}`} />
            </button>
          ) : null}
          {isRenaming ? (
            <input
              className="text-base min-h-12 w-full rounded-md border border-primary/30 bg-background px-2"
              value={draftTitle}
              maxLength={80}
              aria-label="Adventure name"
              onChange={(e) => onDraftChange(e.target.value)}
            />
          ) : (
            <p className="break-words font-display text-xl font-medium">{campaignCardDisplayTitle(card)}</p>
          )}
          <p className="text-sm text-muted-foreground break-words">
            {placeLabel(card.location)}
            {card.scenarioLabel ? ` · ${card.scenarioLabel}` : ""}
            {" · "}
            {statusLabel(card.status)}
          </p>
          <p className="text-xs text-muted-foreground">
            {card.prologueLabel ?? `${card.turnCount} turns · ${card.lastPlayedLabel}`}
          </p>
          {card.voyageLead && (
            <p className="mt-1 text-sm leading-snug break-words text-foreground/90">{card.voyageLead}</p>
          )}
        </div>
        {!card.archivedAt && card.party === "coop" && card.status !== "finished" ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            aria-label="Copy invite link"
            onClick={() => onCopyInvite(card.sessionId)}
          >
            {copiedInvite === card.sessionId ? (
              <Check className="size-3.5 text-green-500" />
            ) : (
              <Link2 className="size-3.5" />
            )}
          </Button>
        ) : null}
      </div>

      <Button
        type="button"
        variant={primary ? "default" : "outline"}
        className="min-h-11 w-full rounded-md text-base"
        disabled={pendingId === card.sessionId}
        onClick={() => onResume(card)}
      >
        {card.archivedAt ? "Restore and open" : !card.characterName ? "Finish your hero" : card.status === "waiting" ? "Return to party" : ADVENTURE_CONTINUE_LABEL}
      </Button>

      <div className="flex flex-wrap gap-2 min-w-0">
        {card.isOwner ? (
          isRenaming ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => onRenameSave(card.sessionId)}
                disabled={pendingId === card.sessionId}
              >
                Save
              </Button>
              <Button type="button" variant="ghost" className="min-h-11" onClick={onRenameCancel}>
                Cancel
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => onRenameStart(card)}
              disabled={pendingId === card.sessionId}
            >
              Rename
            </Button>
          )
        ) : null}

        <a
          className="inline-flex min-h-11 items-center rounded-md border border-primary/30 px-3 text-sm"
          href={`/api/game/${card.sessionId}/export`}
        >
          Story book
        </a>

        {card.isOwner ? (
          card.archivedAt ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pendingId === card.sessionId}
              onClick={() => onRestore(card.sessionId)}
            >
              Restore
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pendingId === card.sessionId}
              onClick={() => onArchive(card.sessionId)}
            >
              Archive
            </Button>
          )
        ) : null}

        {card.isOwner ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 text-destructive hover:text-destructive"
                disabled={pendingId === card.sessionId}
                aria-label="Delete adventure"
              >
                <Trash2 className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this adventure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes the game and its history. This can&apos;t be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => onDelete(card.sessionId)}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null}
      </div>
    </article>
  )
}

export function CampaignLibrary({
  initialCards,
  onCardsChange,
  variant = "lobby",
  pinnedIds = [],
  onTogglePin,
  hideAdventuresToolbar = false,
  adventureQuery: controlledQuery,
  adventureFilter: controlledFilter,
  adventureSort: controlledSort,
  onAdventureQuery,
  onAdventureFilter,
  onAdventureSort,
}: {
  initialCards: CampaignLibraryCard[]
  onCardsChange?: (cards: CampaignLibraryCard[]) => void
  variant?: "lobby" | "library"
  pinnedIds?: readonly string[]
  onTogglePin?: (sessionId: string) => void
  hideAdventuresToolbar?: boolean
  adventureQuery?: string
  adventureFilter?: AdventureFilter
  adventureSort?: AdventureSort
  onAdventureQuery?: (value: string) => void
  onAdventureFilter?: (value: AdventureFilter) => void
  onAdventureSort?: (value: AdventureSort) => void
}) {
  const router = useRouter()
  const [cards, setCards] = useState(initialCards)
  const [showArchived, setShowArchived] = useState(false)
  const [internalQuery, setInternalQuery] = useState("")
  const [internalFilter, setInternalFilter] = useState<AdventureFilter>("all")
  const [internalSort, setInternalSort] = useState<AdventureSort>("recent")
  const query = controlledQuery ?? internalQuery
  const adventureFilter = controlledFilter ?? internalFilter
  const adventureSort = controlledSort ?? internalSort
  const setQuery = onAdventureQuery ?? setInternalQuery
  const setAdventureFilter = onAdventureFilter ?? setInternalFilter
  const setAdventureSort = onAdventureSort ?? setInternalSort
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState("")
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [copiedInvite, setCopiedInvite] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      const next = await listCampaignLibrary()
      setCards(next)
      onCardsChange?.(next)
    } catch {
      toast.error("Couldn’t refresh your adventures. Try again.")
    }
    setIsRefreshing(false)
  }, [onCardsChange])

  const sourceCards = useMemo(() => {
    if (variant !== "library") return cards
    return filterAdventures({
      cards,
      query,
      filter: adventureFilter,
      sort: adventureSort,
      pinnedIds,
    })
  }, [cards, variant, query, adventureFilter, adventureSort, pinnedIds])

  const active = useMemo(
    () => sourceCards.filter((c) => !c.archivedAt && c.status !== "finished"),
    [sourceCards],
  )
  const completed = useMemo(
    () => sourceCards.filter((c) => !c.archivedAt && c.status === "finished"),
    [sourceCards],
  )
  const archived = useMemo(() => sourceCards.filter((c) => c.archivedAt), [sourceCards])

  const unfilteredActiveCount = useMemo(
    () => cards.filter((c) => !c.archivedAt && c.status !== "finished").length,
    [cards],
  )
  const unfilteredCompletedCount = useMemo(
    () => cards.filter((c) => !c.archivedAt && c.status === "finished").length,
    [cards],
  )
  const showLibraryFilterEmpty =
    variant === "library" &&
    !showArchived &&
    (unfilteredActiveCount > 0 || unfilteredCompletedCount > 0) &&
    active.length === 0 &&
    completed.length === 0

  const showClearToolbar =
    variant === "library" &&
    (query.trim().length > 0 || adventureFilter !== "all" || adventureSort !== "recent")

  const pinSet = useMemo(() => new Set(pinnedIds), [pinnedIds])

  if (variant === "lobby" && cards.length === 0) return null

  const handleResume = async (card: CampaignLibraryCard) => {
    setPendingId(card.sessionId)
    try {
      if (card.archivedAt) {
        const result = await restoreCampaign(card.sessionId)
        if (!result.ok) {
          if (result.code === "FORBIDDEN") toast.error("Only the host can change this adventure.")
          else if (result.code === "RATE") toast.error("Too many changes. Try again in a minute.")
          return
        }
        toast.success("Restored")
        await refresh()
      }
      router.push(`/game/${card.sessionId}`)
    } finally {
      setPendingId(null)
    }
  }

  const handleRenameSave = async (sessionId: string) => {
    setPendingId(sessionId)
    try {
      const result = await renameCampaign(sessionId, draftTitle)
      if (!result.ok) {
        if (result.code === "INVALID") toast.error("Use 2 to 80 characters.")
        else if (result.code === "FORBIDDEN") toast.error("Only the host can change this adventure.")
        else if (result.code === "RATE") toast.error("Too many changes. Try again in a minute.")
        return
      }
      toast.success("Renamed")
      setRenamingId(null)
      await refresh()
    } finally {
      setPendingId(null)
    }
  }

  const handleArchive = async (sessionId: string) => {
    setPendingId(sessionId)
    try {
      const result = await archiveCampaign(sessionId)
      if (!result.ok) {
        if (result.code === "FORBIDDEN") toast.error("Only the host can change this adventure.")
        else if (result.code === "RATE") toast.error("Too many changes. Try again in a minute.")
        return
      }
      toast.success("Archived. Find it under Archived.")
      await refresh()
    } finally {
      setPendingId(null)
    }
  }

  const handleRestore = async (sessionId: string) => {
    setPendingId(sessionId)
    try {
      const result = await restoreCampaign(sessionId)
      if (!result.ok) {
        if (result.code === "FORBIDDEN") toast.error("Only the host can change this adventure.")
        else if (result.code === "RATE") toast.error("Too many changes. Try again in a minute.")
        return
      }
      toast.success("Restored")
      await refresh()
    } finally {
      setPendingId(null)
    }
  }

  const handleDelete = async (sessionId: string) => {
    setPendingId(sessionId)
    try {
      const result = await leaveGameSession(sessionId)
      const next = cards.filter((c) => c.sessionId !== sessionId)
      setCards(next)
      onCardsChange?.(next)
      toast.success(
        "transferred" in result
          ? "You left the party — your campaign continues for the others."
          : "abandoned" in result
            ? "You left the adventure."
            : "Adventure deleted.",
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove game")
    } finally {
      setPendingId(null)
    }
  }

  const copyInvite = (sessionId: string) => {
    const link = `${window.location.origin}/join/${sessionId}`
    void navigator.clipboard.writeText(link)
    setCopiedInvite(sessionId)
    setTimeout(() => setCopiedInvite(null), 2000)
  }

  const cardProps = {
    showPin: variant === "library" && Boolean(onTogglePin),
    pinned: false as boolean,
    onTogglePin,
    pendingId,
    renamingId,
    draftTitle,
    copiedInvite,
    onResume: (c: CampaignLibraryCard) => void handleResume(c),
    onRenameStart: (c: CampaignLibraryCard) => {
      setRenamingId(c.sessionId)
      setDraftTitle(c.name)
    },
    onRenameSave: (id: string) => void handleRenameSave(id),
    onRenameCancel: () => setRenamingId(null),
    onDraftChange: setDraftTitle,
    onArchive: (id: string) => void handleArchive(id),
    onRestore: (id: string) => void handleRestore(id),
    onDelete: (id: string) => void handleDelete(id),
    onCopyInvite: copyInvite,
  }

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden space-y-3">
      {variant === "library" && !hideAdventuresToolbar ? (
        <AdventuresToolbar
          query={query}
          filter={adventureFilter}
          sort={adventureSort}
          onQuery={setQuery}
          onFilter={setAdventureFilter}
          onSort={setAdventureSort}
          onClear={() => {
            setQuery("")
            setAdventureFilter("all")
            setAdventureSort("recent")
          }}
          showClear={showClearToolbar}
        />
      ) : null}

      <div className="flex items-center justify-between gap-2 min-w-0">
        <Link href="/adventures" className="inline-flex min-h-11 items-center font-display text-xl tracking-tight text-primary">
          My Adventures
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            className="min-h-11 rounded-full px-4 text-sm border border-border aria-pressed:bg-secondary aria-pressed:text-primary"
            aria-pressed={showArchived}
            onClick={() => setShowArchived((v) => !v)}
          >
            Archived
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="Refresh game list"
            disabled={isRefreshing}
            onClick={() => void refresh()}
          >
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {showLibraryFilterEmpty ? (
        <p className="text-sm text-muted-foreground">No adventures match these filters. Try a shorter name or clear the filters.</p>
      ) : null}

      {variant === "library" && cards.length === 0 && !showLibraryFilterEmpty ? (
        <p className="text-sm text-muted-foreground">No adventures yet. Start one below.</p>
      ) : null}

      {showArchived && archived.length === 0 ? (
        <p className="text-sm text-muted-foreground">No archived adventures.</p>
      ) : null}

      <div className="space-y-2">
        {showArchived
          ? archived.map((card) => (
              <AdventureCard
                key={card.sessionId}
                card={card}
                {...cardProps}
                pinned={pinSet.has(card.sessionId)}
              />
            ))
          : (
            <>
              {active.map((card, index) => (
                <AdventureCard
                  key={card.sessionId}
                  card={card}
                  {...cardProps}
                  pinned={pinSet.has(card.sessionId)}
                  primary={variant === "library" && index === 0}
                />
              ))}
              {completed.length > 0 ? (
                <p className="text-xs uppercase tracking-wide text-muted-foreground pt-2">Completed</p>
              ) : null}
              {completed.map((card) => (
                <AdventureCard
                  key={card.sessionId}
                  card={card}
                  {...cardProps}
                  pinned={pinSet.has(card.sessionId)}
                />
              ))}
            </>
            )}
      </div>
    </div>
  )
}
