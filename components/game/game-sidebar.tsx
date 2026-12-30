"use client"

import type { Player, InventoryItem } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Map, BookOpen, Dice6, Package, ChevronLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { InventoryPanel, PartyPanel } from "@/components/hud"
import { CharacterSheet } from "@/components/hud/character-sheet"
import { JournalPanel } from "@/components/hud/journal-panel"
import type { JournalTabId } from "@/components/journal/journal-tabs"
import { CompanionsPanel } from "@/components/hud/companions-panel"
import { CompanionCodex } from "@/components/game/companion-codex"
import type { HeroCardData } from "@/lib/game/hero-card"
import type { MilestoneStatus } from "@/lib/game/milestones"
import type { ChapterRecap } from "@/lib/game/chapter-recap"
import type { AffectionDelta, StoryMemory } from "@/lib/game/story-memory"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import type { PinnedFact } from "@/lib/game/pinned-facts"
import type { TranscriptSearchMessage } from "@/lib/game/transcript-search"
import type { ChapterTimelineMessage } from "@/lib/game/chapter-timeline"

type RightPanel = "dice" | "map" | "spellbook" | "inventory"

export interface GameSidebarProps {
  open: boolean
  currentPlayer: Player
  allPlayers: Player[]
  inventory: InventoryItem[]
  effectiveAC: number
  playerSpells: string[]
  isWaitingForRoll: boolean
  rightPanelContent: RightPanel | null
  onClose: () => void
  onSelectPanel: (panel: RightPanel) => void
  onToggleEquip: (itemId: string, equipped: boolean) => void
  storyMemory: StoryMemory | null
  recap: ChapterRecap
  sessionId: string
  milestones: MilestoneStatus[]
  bondDeltas?: AffectionDelta[]
  onAppearanceSaved?: () => void
  onUseItem?: (itemId: string) => void
  onDropItem?: (itemId: string) => void
  isHost?: boolean
  currentTurnPlayerId?: string | null
  onBookmarksChange?: (bookmarks: StoryBookmark[]) => void
  heroCard: HeroCardData
  onSpeakCompanion: (prompt: string) => void
  transcriptMessages?: readonly TranscriptSearchMessage[]
  bookmarkedIds?: readonly string[]
  onJumpToMessage?: (messageId: string) => void
  onPinnedFactsChange?: (facts: PinnedFact[]) => void
  onPlayerNotesChange?: (notes: string | null) => void
  timelineMessages?: readonly ChapterTimelineMessage[]
  searchRequest?: number
  onOpenStorybook?: () => void
  journalTabRequest?: JournalTabId | null
  journalTabNonce?: number
}

const TOOL_BUTTONS = [
  { key: "map" as const, icon: Map, label: "Map" },
  { key: "spellbook" as const, icon: BookOpen, label: "Spells" },
  { key: "dice" as const, icon: Dice6, label: "Dice" },
  { key: "inventory" as const, icon: Package, label: "Items" },
]

/**
 * Desktop left sidebar: character sheet, tool buttons, party, inventory, and
 * the mature-mode toggle. Presentational — GameBoard owns state + handlers.
 */
export function GameSidebar({
  open,
  currentPlayer,
  allPlayers,
  inventory,
  effectiveAC,
  playerSpells,
  isWaitingForRoll,
  rightPanelContent,
  onClose,
  onSelectPanel,
  onToggleEquip,
  storyMemory,
  recap,
  sessionId,
  milestones,
  bondDeltas,
  onAppearanceSaved,
  onUseItem,
  onDropItem,
  isHost = false,
  currentTurnPlayerId = null,
  onBookmarksChange,
  heroCard,
  onSpeakCompanion,
  transcriptMessages,
  bookmarkedIds,
  onJumpToMessage,
  onPinnedFactsChange,
  onPlayerNotesChange,
  timelineMessages,
  searchRequest,
  onOpenStorybook,
  journalTabRequest,
  journalTabNonce = 0,
}: GameSidebarProps) {
  return (
    <aside
      className={cn(
        "hidden md:flex flex-col border-r border-border bg-sidebar/80 backdrop-blur-sm transition-all duration-300 shrink-0",
        open ? "w-72 lg:w-80 overflow-x-hidden" : "w-0 overflow-hidden border-r-0",
      )}
    >
      {open && (
        <div className="flex flex-col h-full">
          {/* Sidebar header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-sidebar-border shrink-0">
            <h2 className="text-sm font-semibold font-display text-sidebar-foreground tracking-wide">
              {currentPlayer.character_name || "Adventurer"}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="size-7"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="size-4" />
            </Button>
          </div>

          <ScrollArea className="flex-1 min-h-0 [&_[data-slot=scroll-area-viewport]>div]:!block [&_[data-slot=scroll-area-viewport]>div]:!min-w-0 [&_[data-slot=scroll-area-viewport]>div]:max-w-full">
            <div className="min-w-0 max-w-full space-y-3 overflow-x-hidden p-3">
              <CharacterSheet
                player={currentPlayer}
                inventory={inventory}
                effectiveArmorClass={effectiveAC}
                sessionId={sessionId}
                milestones={milestones}
                heroCard={heroCard}
                onAppearanceSaved={onAppearanceSaved}
                onToggleEquip={onToggleEquip}
                onUseItem={onUseItem}
                onDropItem={onDropItem}
                onOpenStorybook={onOpenStorybook}
              />
              <div id="play-journal">
              <JournalPanel
                memory={storyMemory}
                recap={recap}
                sessionId={sessionId}
                onBookmarksChange={onBookmarksChange}
                transcriptMessages={transcriptMessages}
                timelineMessages={timelineMessages}
                bookmarkedIds={bookmarkedIds}
                currentPlayerId={currentPlayer.id}
                onJumpToMessage={onJumpToMessage}
                canEditPinnedFacts={isHost}
                onPinnedFactsChange={onPinnedFactsChange}
                canEditPlayerNotes={isHost}
                onPlayerNotesChange={onPlayerNotesChange}
                canReact={isHost}
                searchRequest={searchRequest}
                onOpenStorybook={onOpenStorybook}
                journalTabRequest={journalTabRequest}
                journalTabNonce={journalTabNonce}
              />
              </div>
              <div id="play-bonds">
                <CompanionsPanel memory={storyMemory} deltas={bondDeltas} />
              </div>
              <CompanionCodex memory={storyMemory} onSpeak={onSpeakCompanion} />

              {/* Tool Buttons */}
              <div className="grid grid-cols-2 gap-2">
                {TOOL_BUTTONS.map(({ key, icon: Icon, label }) => {
                  const disabled = key === "spellbook" && playerSpells.length === 0
                  const pulse = key === "dice" && isWaitingForRoll
                  return (
                    <Button
                      key={key}
                      variant={rightPanelContent === key ? "default" : "outline"}
                      size="sm"
                      onClick={() => onSelectPanel(key)}
                      className={cn(
                        "h-auto py-2 flex-col gap-1",
                        rightPanelContent !== key && "bg-muted/30 hover:bg-muted/50 border-border",
                        pulse && "animate-pulse border-destructive",
                      )}
                      disabled={disabled}
                      title={disabled ? "No spells known yet. This hero has no spells to cast." : undefined}
                      aria-label={disabled ? "Spells. No spells known yet." : `Open ${label}`}
                      aria-pressed={rightPanelContent === key}
                    >
                      <Icon className="size-4" />
                      <span className="text-[10px]">{label}</span>
                    </Button>
                  )
                })}
              </div>
              {playerSpells.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">No spells known yet. This hero has no spells to cast.</p>
              ) : null}

              {allPlayers.length > 1 && (
                <PartyPanel
                  players={allPlayers}
                  currentPlayerId={currentPlayer.id}
                  sessionId={sessionId}
                  isHost={isHost}
                  currentTurnPlayerId={currentTurnPlayerId}
                />
              )}
              <InventoryPanel
                items={inventory}
                gold={currentPlayer.gold}
                onToggleEquip={onToggleEquip}
                onUseItem={onUseItem}
                onDropItem={onDropItem}
              />
            </div>
          </ScrollArea>
        </div>
      )}
    </aside>
  )
}
