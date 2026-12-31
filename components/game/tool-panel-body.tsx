"use client"

import { useState } from "react"
import type { DiceRoll, Player, InventoryItem } from "@/lib/types"
import { WorldMap } from "@/components/world-map"
import { TravelGuide } from "@/components/game/world-scene"
import { characterMetaFromConditions } from "@/lib/game/character-meta"
import { Spellbook } from "@/components/spellbook"
import { InventoryPanel } from "@/components/hud"
import { DicePanelContent } from "@/components/game/dice-panel-content"
import type { DiscoveredLocation } from "@/lib/game/world-map-log"
import type { LocationId } from "@/lib/game/locations"
import { RegionMapView } from "@/components/explore/map"
import { readExploreTravelWorldState } from "@/lib/game/explore/travel-resolve"
import type { RomanceStage } from "@/lib/game/bonds/types"
import { readWorldClock, timeLabel } from "@/lib/game/world-clock"
import { locationById, resolveLocationId } from "@/lib/game/locations"
import { sameLocationId } from "@/lib/game/location-id"

type RightPanel = "dice" | "map" | "spellbook" | "inventory"

export interface ToolPanelBodyProps {
  content: RightPanel
  sessionId: string
  currentPlayer: Player
  inventory: InventoryItem[]
  playerSpells: string[]
  currentLocation: string
  pendingDiceRoll: { dice: string; modifier: number; purpose: string; dc?: number } | null
  onRoll: (result: { expression: string; dice: { value: number }[]; total: number }) => Promise<void>
  onAutoRoll?: () => Promise<DiceRoll>
  onPendingRollFinished?: () => void
  onTravel: (locationName: string) => void
  onCastSpell: (spell: string) => void
  onToggleEquip: (itemId: string, equipped: boolean) => void
  onClose: () => void
  discoveredLocations?: DiscoveredLocation[]
  onPrefillTravel?: (placeName: string) => void
  travelDisabled?: boolean
  travelBlockedMessage?: string | null
  /** Inventory is offered as a panel on desktop but not in the mobile sheet. */
  includeInventory?: boolean
  diceMessages?: unknown
  storyMemory?: Record<string, unknown> | null
  roomLocationId?: LocationId
  bondStages?: Record<string, RomanceStage>
  locationChipDisabled?: boolean
  onStoryItemUse?: (storyItemId: string) => Promise<void>
  onStoryItemGift?: (storyItemId: string, npcId: string) => Promise<void>
  exploreRegionMap?: {
    currentLocationId: LocationId
    onTravelHere: (to: LocationId) => void
    onFastTravel: (to: LocationId) => void
  }
}

/**
 * Shared body for the dice / map / spellbook / inventory tool panel. Rendered
 * inside both the desktop right aside and the mobile bottom sheet so the two
 * stay in lockstep. Presentational — GameBoard owns the state and handlers.
 */
export function ToolPanelBody({
  content,
  sessionId,
  currentPlayer,
  inventory,
  playerSpells,
  currentLocation,
  pendingDiceRoll,
  onRoll,
  onAutoRoll,
  onPendingRollFinished,
  onTravel,
  onCastSpell,
  onToggleEquip,
  onClose,
  discoveredLocations,
  onPrefillTravel,
  travelDisabled,
  travelBlockedMessage,
  includeInventory = false,
  diceMessages,
  storyMemory = null,
  roomLocationId,
  bondStages,
  locationChipDisabled,
  onStoryItemUse,
  onStoryItemGift,
  exploreRegionMap,
}: ToolPanelBodyProps) {
  const [selectedLocation, setSelectedLocation] = useState<LocationId | null>(null)
  const character = content === "map" ? characterMetaFromConditions(currentPlayer.conditions) : undefined
  const playerItems = inventory.filter((item) => item.player_id === currentPlayer.id)
  const clock = readWorldClock(storyMemory)
  const locationHeader =
    roomLocationId != null
      ? `${locationById(roomLocationId).name} · ${timeLabel(clock.time)}`
      : null
  const travelHarborStop = (placeName: string) => {
    const destinationId = resolveLocationId(placeName)
    if (
      destinationId &&
      exploreRegionMap &&
      !travelDisabled &&
      !sameLocationId(destinationId, exploreRegionMap.currentLocationId)
    ) {
      exploreRegionMap.onTravelHere(destinationId)
      return
    }
    onTravel(placeName)
  }
  const enterMapPlace = (locationId: LocationId) => {
    if (
      exploreRegionMap &&
      !travelDisabled &&
      !sameLocationId(locationId, exploreRegionMap.currentLocationId)
    ) {
      exploreRegionMap.onTravelHere(locationId)
      return
    }
    onClose()
  }

  return (
    <>
      {content === "dice" && (
        <DicePanelContent
          pendingDiceRoll={pendingDiceRoll}
          sessionId={sessionId}
          onRoll={onRoll}
          onAutoRoll={pendingDiceRoll ? onAutoRoll : undefined}
          onPendingRollFinished={onPendingRollFinished}
          diceMessages={diceMessages}
        />
      )}
      {content === "map" && (
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#0b2031] p-3" data-testid="world-map-panel">
          <TravelGuide
            key={`${currentLocation}-destinations`}
            part="destinations"
            hero={currentPlayer.character_name || "Hero"}
            location={currentLocation}
            look={character?.harborLook}
            ancestry={character?.appearance?.lineage}
            inventory={playerItems}
            blocked={travelDisabled}
            blockedMessage={travelBlockedMessage}
            travel={travelHarborStop}
          />
          {exploreRegionMap ? (
            <div className="mt-3">
              <RegionMapView
                state={readExploreTravelWorldState(
                  storyMemory,
                  exploreRegionMap.currentLocationId,
                )}
                memory={storyMemory}
                layout="embedded"
                selectedId={selectedLocation}
                onSelectNode={setSelectedLocation}
                onEnter={enterMapPlace}
                travelBlocked={travelDisabled}
                onTravelHere={exploreRegionMap.onTravelHere}
                onFastTravel={exploreRegionMap.onFastTravel}
              />
            </div>
          ) : null}
          <div className="mt-3">
            <TravelGuide
              key={`${currentLocation}-details`}
              part="details"
              hero={currentPlayer.character_name || "Hero"}
              location={currentLocation}
              look={character?.harborLook}
              ancestry={character?.appearance?.lineage}
              inventory={playerItems}
              blocked={travelDisabled}
              blockedMessage={travelBlockedMessage}
              travel={travelHarborStop}
            />
          </div>
          <details className="mt-2 border-t border-amber-200/30">
            <summary className="min-h-11 cursor-pointer py-3 text-amber-100">Landmarks & discovered places</summary>
            <WorldMap
              currentLocation={currentLocation}
              onLocationSelect={onTravel}
              onClose={onClose}
              discovered={discoveredLocations}
              onPrefillTravel={onPrefillTravel}
              travelDisabled={travelDisabled}
            />
          </details>
        </div>
      )}
      {content === "spellbook" && playerSpells.length > 0 && (
        <Spellbook
          spells={playerSpells}
          characterClass={currentPlayer.character_class || ""}
          onCastSpell={onCastSpell}
          onClose={onClose}
        />
      )}
      {includeInventory && content === "inventory" && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
          {locationHeader ? (
            <p className="text-xs text-muted-foreground min-h-11 flex items-center">{locationHeader}</p>
          ) : null}
          <InventoryPanel
            items={playerItems}
            gold={currentPlayer.gold}
            onToggleEquip={onToggleEquip}
            satchelProps={
              roomLocationId && onStoryItemUse && onStoryItemGift
                ? {
                    locationId: roomLocationId,
                    memory: storyMemory,
                    bondStages,
                    disabled: locationChipDisabled,
                    onUse: onStoryItemUse,
                    onGive: onStoryItemGift,
                  }
                : undefined
            }
          />
        </div>
      )}
    </>
  )
}
