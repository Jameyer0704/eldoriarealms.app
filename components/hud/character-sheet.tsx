"use client"

import type { Player, InventoryItem } from "@/lib/types"
import { CharacterPanel } from "@/components/hud/character-panel"
import { HeroPortrait } from "@/components/game/hero-portrait"
import { Button } from "@/components/ui/button"
import { MilestonesStrip } from "@/components/hud/milestones-strip"
import type { MilestoneStatus } from "@/lib/game/milestones"
import { HeroCardShare } from "@/components/game/hero-card-share"
import { KeepsakesPanel } from "@/components/hud/keepsakes-panel"
import type { HeroCardData } from "@/lib/game/hero-card"

export function CharacterSheet({
  player,
  inventory,
  effectiveArmorClass,
  sessionId,
  milestones,
  heroCard,
  onAppearanceSaved,
  onToggleEquip,
  onUseItem,
  onDropItem,
  onOpenStorybook,
}: {
  player: Player
  inventory: InventoryItem[]
  effectiveArmorClass?: number
  sessionId: string
  milestones: MilestoneStatus[]
  heroCard: HeroCardData
  onAppearanceSaved?: () => void
  onToggleEquip?: (itemId: string, equipped: boolean) => void
  onUseItem?: (itemId: string) => void
  onDropItem?: (itemId: string) => void
  onOpenStorybook?: () => void
}) {
  const equipped = inventory.filter((item) => item.is_equipped)
  const consumables = inventory.filter((item) => {
    if (item.is_equipped) return false
    const t = (item.item_type ?? "").toLowerCase()
    return t === "potion" || t === "consumable"
  })

  return (
    <section className="min-w-0 max-w-full space-y-3 overflow-x-hidden">
      <div className="flex min-w-0 items-center gap-3">
        <HeroPortrait player={player} size={72} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm truncate">{player.character_name || "Adventurer"}</p>
          <p className="text-xs text-muted-foreground truncate">
            {player.character_class} · {player.character_race}
          </p>
        </div>
      </div>

      <MilestonesStrip milestones={milestones} />

      <KeepsakesPanel conditions={player.conditions} />

      <CharacterPanel
        player={player}
        effectiveArmorClass={effectiveArmorClass}
        sessionId={sessionId}
        onAppearanceSaved={onAppearanceSaved}
      />

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Equipped</h3>
        {equipped.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nothing equipped yet.</p>
        ) : (
          equipped.map((item) => (
            <GearRow
              key={item.id}
              item={item}
              onToggleEquip={onToggleEquip}
              onUseItem={onUseItem}
              onDropItem={onDropItem}
            />
          ))
        )}
      </div>

      {consumables.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Consumables</h3>
          {consumables.map((item) => (
            <GearRow
              key={item.id}
              item={item}
              onToggleEquip={onToggleEquip}
              onUseItem={onUseItem}
              onDropItem={onDropItem}
            />
          ))}
        </div>
      ) : null}

      <a
        href={`/api/game/${sessionId}/export`}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md border text-sm"
      >
        Download story book
      </a>
      <a
        href={`/api/game/${sessionId}/export?format=html`}
        className="inline-flex min-h-[44px] w-full min-w-0 max-w-full items-center justify-center rounded-md border px-3 text-base break-words"
      >
        Download HTML Book
      </a>
      {onOpenStorybook ? (
        <button
          type="button"
          className="inline-flex min-h-[44px] w-full min-w-0 max-w-full items-center justify-center rounded-md border px-3 text-base break-words"
          onClick={onOpenStorybook}
        >
          Read as Book
        </button>
      ) : null}
      <HeroCardShare data={heroCard} />
    </section>
  )
}

function GearRow({
  item,
  onToggleEquip,
  onUseItem,
  onDropItem,
}: {
  item: InventoryItem
  onToggleEquip?: (itemId: string, equipped: boolean) => void
  onUseItem?: (itemId: string) => void
  onDropItem?: (itemId: string) => void
}) {
  const t = (item.item_type ?? "").toLowerCase()
  const isConsumable = t === "potion" || t === "consumable"

  return (
    <div className="flex min-h-11 min-w-0 items-center gap-2">
      <span className="flex-1 truncate text-sm">{item.item_name}</span>
      {onToggleEquip ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 shrink-0"
          onClick={() => onToggleEquip(item.id, !item.is_equipped)}
        >
          {item.is_equipped ? "Stow" : "Equip"}
        </Button>
      ) : null}
      {isConsumable && onUseItem ? (
        <Button type="button" size="sm" className="min-h-11 shrink-0" onClick={() => onUseItem(item.id)}>
          Use
        </Button>
      ) : null}
      {onDropItem ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 shrink-0 text-destructive"
          onClick={() => onDropItem(item.id)}
        >
          Drop
        </Button>
      ) : null}
    </div>
  )
}