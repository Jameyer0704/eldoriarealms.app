"use client"

import { useEffect, useRef, useState, type ComponentProps } from "react"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import type { Player, InventoryItem } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { HeartHandshake, Map, BookOpen, Dice6, Package, User, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { InventoryPanel, PartyPanel } from "@/components/hud"
import { KeepsakesPanel } from "@/components/hud/keepsakes-panel"
import { CharacterSheet } from "@/components/hud/character-sheet"
import { JournalPanel } from "@/components/hud/journal-panel"
import { CompanionsPanel } from "@/components/hud/companions-panel"
import { CompanionCodex } from "@/components/game/companion-codex"
import { LibraryCodex } from "@/components/game/library-codex"
import { QuestSheet } from "@/components/game/quest-sheet"
import { PowerSheet } from "@/components/game/power-sheet"
import type { HeroCardData } from "@/lib/game/hero-card"
import type { MilestoneStatus } from "@/lib/game/milestones"
import type { ChapterRecap } from "@/lib/game/chapter-recap"
import type { AffectionDelta, StoryMemory } from "@/lib/game/story-memory"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import type { PinnedFact } from "@/lib/game/pinned-facts"
import type { TranscriptSearchMessage } from "@/lib/game/transcript-search"
import type { ChapterTimelineMessage } from "@/lib/game/chapter-timeline"
import type { JournalTabId } from "@/components/journal/journal-tabs"

export type DrawerTab = "character" | "story" | "inventory" | "party" | "tools" | "bonds"

export interface MobileDrawerContentProps {
  storyMemory?: StoryMemory | null
  recap: ChapterRecap
  mobileDrawerTab: DrawerTab
  setMobileDrawerTab: (tab: DrawerTab) => void
  currentPlayer: Player
  inventory: InventoryItem[]
  allPlayers: Player[]
  playerSpells: string[]
  isWaitingForRoll: boolean
  setRightPanelContent: (val: "dice" | "map" | "spellbook" | "inventory" | null) => void
  setMobileDrawerOpen: (val: boolean) => void
  effectiveAC: number
  sessionId: string
  milestones: MilestoneStatus[]
  bondDeltas?: AffectionDelta[]
  onAppearanceSaved?: () => void
  onToggleEquip: (itemId: string, equipped: boolean) => void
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
  onOpenGuide?: () => void
  onOpenStorybook?: () => void
  onComposeAction?: (text: string) => void
  journalTabRequest?: JournalTabId | null
  journalTabNonce?: number
}

export function MobileGameDrawer({
  open,
  onCloseAutoFocus,
  ...props
}: MobileDrawerContentProps & {
  open: boolean
  onCloseAutoFocus: ComponentProps<typeof DrawerContent>["onCloseAutoFocus"]
}) {
  return (
    <Drawer open={open} onOpenChange={props.setMobileDrawerOpen}>
      <DrawerContent className="h-[75dvh] flex flex-col" onCloseAutoFocus={onCloseAutoFocus}>
        <DrawerTitle className="sr-only">Character & Tools</DrawerTitle>
        <DrawerDescription className="sr-only">
          Open Story for your journal, Items for keepsakes, or Bonds for companions.
        </DrawerDescription>
        <MobileDrawerContent {...props} />
      </DrawerContent>
    </Drawer>
  )
}

/**
 * Mobile drawer with a dedicated story tab for journal and search.
 * Purely presentational — all state lives in the GameBoard container.
 */
export function MobileDrawerContent({
  mobileDrawerTab,
  storyMemory = null,
  recap,
  setMobileDrawerTab,
  currentPlayer,
  inventory,
  allPlayers,
  playerSpells,
  isWaitingForRoll,
  setRightPanelContent,
  setMobileDrawerOpen,
  effectiveAC,
  sessionId,
  milestones,
  bondDeltas,
  onAppearanceSaved,
  onToggleEquip,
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
  onOpenGuide,
  onOpenStorybook,
  onComposeAction,
  journalTabRequest,
  journalTabNonce = 0,
}: MobileDrawerContentProps) {
  const seenIds = useRef<Set<string> | null>(null)
  const [arriveItemIds, setArriveItemIds] = useState<readonly string[]>([])
  useEffect(() => {
    const ids = new Set(inventory.map((item) => item.id))
    if (seenIds.current) {
      const fresh = [...ids].filter((id) => !seenIds.current?.has(id))
      if (fresh.length > 0) setArriveItemIds(fresh)
    }
    seenIds.current = ids
  }, [inventory])
  return (
    <Tabs
      value={mobileDrawerTab}
      onValueChange={(v) => setMobileDrawerTab(v as DrawerTab)}
      className="flex flex-col h-full"
    >
      <TabsList aria-label="Game menu" className="w-full [&_button]:min-w-0 [&_button]:px-0.5 rounded-none border-b border-border h-auto min-h-12 p-1 gap-0.5 shrink-0 bg-muted/30">
        <TabsTrigger value="character" className="flex-1 flex-col sm:flex-row gap-0.5 sm:gap-1.5 min-h-11 py-2 text-[11px] sm:text-xs data-[state=active]:bg-card">
          <User className="size-4 shrink-0" />
          <span>Hero</span>
        </TabsTrigger>
        <TabsTrigger value="story" className="flex-1 flex-col sm:flex-row gap-0.5 sm:gap-1.5 min-h-11 py-2 text-[11px] sm:text-xs data-[state=active]:bg-card">
          <BookOpen className="size-4 shrink-0" />
          <span>Story</span>
        </TabsTrigger>
        <TabsTrigger value="inventory" className="flex-1 flex-col sm:flex-row gap-0.5 sm:gap-1.5 min-h-11 py-2 text-[11px] sm:text-xs data-[state=active]:bg-card">
          <Package className="size-4 shrink-0" />
          <span>Items</span>
        </TabsTrigger>
        <TabsTrigger value="bonds" title="Bonds show how companions feel about you." className="flex-1 flex-col sm:flex-row gap-0.5 sm:gap-1.5 min-h-11 py-2 text-xs data-[state=active]:bg-card">
          <HeartHandshake className="size-4 shrink-0" />
          <span>Bonds</span>
        </TabsTrigger>
        <TabsTrigger value="party" className="flex-1 flex-col sm:flex-row gap-0.5 sm:gap-1.5 min-h-11 py-2 text-[11px] sm:text-xs data-[state=active]:bg-card">
          <Users className="size-4 shrink-0" />
          <span>Party</span>
        </TabsTrigger>
        <TabsTrigger value="tools" className="flex-1 flex-col sm:flex-row gap-0.5 sm:gap-1.5 min-h-11 py-2 text-[11px] sm:text-xs data-[state=active]:bg-card">
          <Dice6 className="size-4 shrink-0" />
          <span>Tools</span>
        </TabsTrigger>
      </TabsList>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">
        <TabsContent value="character" className="m-0 p-3 space-y-3">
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
        </TabsContent>
        <TabsContent value="story" className="m-0 p-3">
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
        </TabsContent>
        <TabsContent value="bonds" className="m-0 space-y-3 p-3">
          <CompanionsPanel memory={storyMemory} deltas={bondDeltas} />
          <CompanionCodex memory={storyMemory} onSpeak={onSpeakCompanion} />
        </TabsContent>
        <TabsContent value="inventory" className="m-0 p-3 space-y-3">
          <InventoryPanel
            items={inventory}
            gold={currentPlayer.gold}
            arriveItemIds={arriveItemIds}
            onToggleEquip={onToggleEquip}
            onUseItem={onUseItem}
            onDropItem={onDropItem}
          />
          <KeepsakesPanel conditions={currentPlayer.conditions} />
        </TabsContent>
        <TabsContent value="party" className="m-0 p-3 space-y-3 overflow-x-hidden">
          {allPlayers.length > 1 && (
            <PartyPanel
              players={allPlayers}
              currentPlayerId={currentPlayer.id}
              sessionId={sessionId}
              isHost={isHost}
              currentTurnPlayerId={currentTurnPlayerId}
            />
          )}
          <LibraryCodex memory={storyMemory} />
        </TabsContent>
        <TabsContent value="tools" className="m-0">
          <div className="p-3 space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRightPanelContent("map"); setMobileDrawerOpen(false) }}
                className="flex-col min-h-[4.5rem] h-auto py-3 gap-1.5"
                aria-label="Open world map"
              >
                <Map className="size-5" />
                <span className="text-[11px]">Map</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRightPanelContent("spellbook"); setMobileDrawerOpen(false) }}
                className="flex-col min-h-[4.5rem] h-auto py-3 gap-1.5"
                disabled={playerSpells.length === 0}
                title={playerSpells.length === 0 ? "No spells known yet. This hero has no spells to cast." : undefined}
                aria-label={playerSpells.length === 0 ? "Spells. No spells known yet." : "Open spellbook"}
              >
                <BookOpen className="size-5" />
                <span className="text-[11px]">Spells</span>
                {playerSpells.length === 0 ? (
                  <span className="text-[10px] text-muted-foreground">No spells known yet</span>
                ) : null}
              </Button>
              <Button
                variant={isWaitingForRoll ? "destructive" : "outline"}
                size="sm"
                onClick={() => { setRightPanelContent("dice"); setMobileDrawerOpen(false) }}
                className={cn("flex-col min-h-[4.5rem] h-auto py-3 gap-1.5", isWaitingForRoll && "animate-pulse")}
                aria-label={isWaitingForRoll ? "Roll required — open dice roller" : "Open dice roller"}
              >
                <Dice6 className="size-5" />
                <span className="text-[11px]">Dice</span>
              </Button>
            </div>
            {onOpenGuide ? (
              <button
                type="button"
                className="min-h-11 w-full text-base rounded-md border border-border"
                onClick={() => {
                  setMobileDrawerOpen(false)
                  onOpenGuide()
                }}
              >
                Guide
              </button>
            ) : null}
            <div id="library-quests">
              <QuestSheet memory={storyMemory} />
            </div>
            <div id="library-powers">
              <PowerSheet memory={storyMemory} onComposeUse={onComposeAction} />
            </div>
          </div>
        </TabsContent>
      </div>
    </Tabs>
  )
}
