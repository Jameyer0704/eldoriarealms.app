"use client"

import type { DiceRoll, Player, InventoryItem } from "@/lib/types"
import { WorldMap } from "@/components/world-map"
import { Spellbook } from "@/components/spellbook"
import { InventoryPanel } from "@/components/hud"
import { DicePanelContent } from "@/components/game/dice-panel-content"
import type { DiscoveredLocation } from "@/lib/game/world-map-log"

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
  /** Inventory is offered as a panel on desktop but not in the mobile sheet. */
  includeInventory?: boolean
  diceMessages?: unknown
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
  includeInventory = false,
  diceMessages,
}: ToolPanelBodyProps) {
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
        <WorldMap
          currentLocation={currentLocation}
          onLocationSelect={onTravel}
          onClose={onClose}
          discovered={discoveredLocations}
          onPrefillTravel={onPrefillTravel}
          travelDisabled={travelDisabled}
        />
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
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          <InventoryPanel items={inventory} gold={currentPlayer.gold} onToggleEquip={onToggleEquip} />
        </div>
      )}
    </>
  )
}
