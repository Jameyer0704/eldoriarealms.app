"use client"

import { CharacterPanel } from "@/components/hud/character-panel"
import { GameSettingsPanel } from "@/components/hud/settings-panel"
import { InventoryPanel } from "@/components/hud/inventory-panel"
import { JournalQuests } from "@/components/journal/journal-quests"
import { NarratorMode } from "@/components/game/narrator-mode"
import type { MatureCraft } from "@/lib/ai/content-mode"
import type { StoryMemory } from "@/lib/game/story-memory"
import type { LocationId } from "@/lib/game/locations"
import type { RomanceStage } from "@/lib/game/bonds/types"
import type { InventoryItem, Player } from "@/lib/types"
import { MapDrawerSlot } from "./map-drawer-slot"
import { PlayAudioSettings } from "./play-audio-settings"
import styles from "./play.module.css"

export function PlayInventoryDrawer({
  items,
  gold,
  locationId,
  memory,
  bondStages,
  disabled,
  onToggleEquip,
  onUseItem,
  onDropItem,
  onStoryItemUse,
  onStoryItemGift,
}: {
  items: InventoryItem[]
  gold: number
  locationId?: LocationId
  memory: Record<string, unknown> | null
  bondStages: Record<string, RomanceStage>
  disabled?: boolean
  onToggleEquip: (itemId: string, equipped: boolean) => void
  onUseItem: (itemId: string) => void
  onDropItem: (itemId: string) => void
  onStoryItemUse: (storyItemId: string) => Promise<void>
  onStoryItemGift: (storyItemId: string, npcId: string) => Promise<void>
}) {
  return (
    <div className={styles.drawerBody}>
      <InventoryPanel
        items={items}
        gold={gold}
        onToggleEquip={onToggleEquip}
        onUseItem={onUseItem}
        onDropItem={onDropItem}
        satchelProps={
          locationId
            ? {
                locationId,
                memory,
                bondStages,
                disabled,
                onUse: onStoryItemUse,
                onGive: onStoryItemGift,
              }
            : undefined
        }
      />
    </div>
  )
}

export function PlayCharacterDrawer({
  player,
  sessionId,
  onAppearanceSaved,
}: {
  player: Player
  sessionId: string
  onAppearanceSaved: () => void
}) {
  return (
    <div className={styles.drawerBody}>
      <CharacterPanel
        player={player}
        sessionId={sessionId}
        effectiveArmorClass={player.armor_class}
        onAppearanceSaved={onAppearanceSaved}
      />
    </div>
  )
}

export function PlayJournalDrawer({ memory }: { memory: StoryMemory | null }) {
  return (
    <div className={styles.drawerBody}>
      <JournalQuests memory={memory} />
    </div>
  )
}

export function PlaySettingsDrawer({
  sessionId,
  mature,
  craft,
  guest,
  solo,
  disabled,
  onMatureChange,
  onNarratorModeChange,
  onCraftChange,
  onSaveAndExit,
  saveBusy,
  saveFailed,
}: {
  sessionId: string
  mature: boolean
  craft: MatureCraft
  guest: boolean
  solo: boolean
  disabled: boolean
  onMatureChange: (enabled: boolean) => void
  onNarratorModeChange: (enabled: boolean) => void
  onCraftChange: (craft: MatureCraft) => void
  onSaveAndExit: () => void
  saveBusy: boolean
  saveFailed: boolean
}) {
  return (
    <div className={styles.drawerBody}>
      <p className={styles.modeStatus} data-testid="mature-mode-status">
        {mature ? "Mature Mode is on for this tale." : "This tale is PG-13."}
      </p>
      <PlayAudioSettings />
      {!guest && solo ? (
        <NarratorMode
          sessionId={sessionId}
          mature={mature}
          disabled={disabled}
          onChange={onNarratorModeChange}
          onBusy={() => undefined}
        />
      ) : null}
      <GameSettingsPanel
        sessionId={sessionId}
        craft={craft}
        onMatureChange={!guest && solo ? onMatureChange : undefined}
        onCraftChange={onCraftChange}
      />
      <button type="button" className={styles.saveExit} onClick={onSaveAndExit} disabled={saveBusy}>
        {saveBusy ? "Saving…" : "Save and exit"}
      </button>
      {saveFailed ? <p role="alert">Couldn’t confirm the save. Try again.</p> : null}
    </div>
  )
}

export { MapDrawerSlot }
