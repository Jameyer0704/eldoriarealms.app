"use client"

import type { Player, InventoryItem } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Map, BookOpen, Dice6, Package, User, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { CharacterPanel, InventoryPanel, PartyPanel } from "@/components/hud"

export interface MobileDrawerContentProps {
  mobileDrawerTab: "character" | "inventory" | "party" | "tools"
  setMobileDrawerTab: (tab: "character" | "inventory" | "party" | "tools") => void
  currentPlayer: Player
  inventory: InventoryItem[]
  allPlayers: Player[]
  playerSpells: string[]
  isWaitingForRoll: boolean
  nsfwMode: boolean
  setNsfwMode: (val: boolean) => void
  setRightPanelContent: (val: "dice" | "map" | "spellbook" | "inventory" | null) => void
  setMobileDrawerOpen: (val: boolean) => void
  setShowAgeVerification: (val: boolean) => void
  effectiveAC: number
  onToggleEquip: (itemId: string, equipped: boolean) => void
}

/**
 * Mobile bottom-drawer body: character / inventory / party / tools tabs.
 * Purely presentational — all state lives in the GameBoard container.
 */
export function MobileDrawerContent({
  mobileDrawerTab,
  setMobileDrawerTab,
  currentPlayer,
  inventory,
  allPlayers,
  playerSpells,
  isWaitingForRoll,
  nsfwMode,
  setNsfwMode,
  setRightPanelContent,
  setMobileDrawerOpen,
  setShowAgeVerification,
  effectiveAC,
  onToggleEquip,
}: MobileDrawerContentProps) {
  return (
    <Tabs
      value={mobileDrawerTab}
      onValueChange={(v) => setMobileDrawerTab(v as "character" | "inventory" | "party" | "tools")}
      className="flex flex-col h-full"
    >
      <TabsList className="w-full rounded-none border-b border-border h-11 shrink-0">
        <TabsTrigger value="character" className="flex-1 gap-1.5 text-xs">
          <User className="size-3.5" />
          <span className="hidden xs:inline">Character</span>
        </TabsTrigger>
        <TabsTrigger value="inventory" className="flex-1 gap-1.5 text-xs">
          <Package className="size-3.5" />
          <span className="hidden xs:inline">Items</span>
        </TabsTrigger>
        <TabsTrigger value="party" className="flex-1 gap-1.5 text-xs" disabled={allPlayers.length <= 1}>
          <Users className="size-3.5" />
          <span className="hidden xs:inline">Party</span>
        </TabsTrigger>
        <TabsTrigger value="tools" className="flex-1 gap-1.5 text-xs">
          <Dice6 className="size-3.5" />
          <span className="hidden xs:inline">Tools</span>
        </TabsTrigger>
      </TabsList>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <TabsContent value="character" className="m-0 p-3">
          <CharacterPanel player={currentPlayer} effectiveArmorClass={effectiveAC} />
        </TabsContent>
        <TabsContent value="inventory" className="m-0 p-3">
          <InventoryPanel items={inventory} onToggleEquip={onToggleEquip} />
        </TabsContent>
        <TabsContent value="party" className="m-0 p-3">
          {allPlayers.length > 1 && (
            <PartyPanel players={allPlayers} currentPlayerId={currentPlayer.id} />
          )}
        </TabsContent>
        <TabsContent value="tools" className="m-0">
          <div className="p-3 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRightPanelContent("map"); setMobileDrawerOpen(false) }}
                className="flex-col h-auto py-3 gap-1"
                aria-label="Open world map"
              >
                <Map className="size-5" />
                <span className="text-[11px]">Map</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRightPanelContent("spellbook"); setMobileDrawerOpen(false) }}
                className="flex-col h-auto py-3 gap-1"
                disabled={playerSpells.length === 0}
                aria-label="Open spellbook"
              >
                <BookOpen className="size-5" />
                <span className="text-[11px]">Spells</span>
              </Button>
              <Button
                variant={isWaitingForRoll ? "destructive" : "outline"}
                size="sm"
                onClick={() => { setRightPanelContent("dice"); setMobileDrawerOpen(false) }}
                className={cn("flex-col h-auto py-3 gap-1", isWaitingForRoll && "animate-pulse")}
                aria-label={isWaitingForRoll ? "Roll required — open dice roller" : "Open dice roller"}
              >
                <Dice6 className="size-5" />
                <span className="text-[11px]">Dice</span>
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!nsfwMode && !localStorage.getItem("dnd_age_verified")) {
                  setShowAgeVerification(true)
                } else {
                  setNsfwMode(!nsfwMode)
                }
              }}
              className={cn("w-full", nsfwMode && "bg-destructive/20 border-destructive text-destructive")}
            >
              {nsfwMode ? "Mature Mode ON" : "PG-13 Mode"}
            </Button>
          </div>
        </TabsContent>
      </div>
    </Tabs>
  )
}
