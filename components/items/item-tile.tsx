"use client"

import type { StoryItem } from "@/lib/content/story-items"
import {
  normalizeItemRarity,
  type ItemRarityKey,
} from "@/lib/game/item-icons"
import type { InventoryItem } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ItemIcon } from "./item-icon"
import { KindBadge } from "./kind-badge"
import satchel from "../satchel/satchel.module.css"
import itemStyles from "./items.module.css"

function rarityClass(rarity: ItemRarityKey): string {
  switch (rarity) {
    case "uncommon":
      return satchel.rarityUncommon
    case "rare":
      return satchel.rarityRare
    case "very_rare":
      return satchel.rarityVeryRare
    case "legendary":
      return satchel.rarityLegendary
    default:
      return satchel.rarityCommon
  }
}

export function ItemTile({
  row,
  story,
  disabled,
  arriving,
  questRibbon,
  onSelect,
}: {
  row: InventoryItem
  story: StoryItem
  disabled?: boolean
  arriving?: boolean
  questRibbon?: string
  onSelect: () => void
}) {
  const rarity = normalizeItemRarity(row.rarity)
  const bossDrop = row.properties?.bossDrop === true
  const name =
    story.name.length > 30 ? `${story.name.slice(0, 29)}…` : story.name

  return (
    <button
      type="button"
      className={cn(
        satchel.tile,
        rarityClass(rarity),
        rarity !== "common" && rarity !== "uncommon" && satchel.tileGlow,
        arriving && satchel.tilePop,
        arriving && rarity === "legendary" && satchel.tileLegendaryPulse,
      )}
      disabled={disabled}
      onClick={onSelect}
      aria-label={`${story.name}, ${row.quantity > 1 ? `quantity ${row.quantity}` : "quantity 1"}`}
    >
      {row.quantity > 1 && (
        <span className={satchel.qty} aria-hidden>
          ×{row.quantity}
        </span>
      )}
      <div className={satchel.iconWrap}>
        <ItemIcon storyItemId={story.id} kind={story.kind} size={64} />
        {bossDrop && (
          <span className={itemStyles.bossCrown} aria-hidden title="Boss drop">
            👑
          </span>
        )}
      </div>
      <span className={satchel.name}>{name}</span>
      <KindBadge kind={story.kind} className={satchel.tileKind} />
      {questRibbon && (
        <span className={satchel.tileRibbon}>{questRibbon}</span>
      )}
      <span className={satchel.tileHover} aria-hidden>
        <strong>{story.name}</strong>
        <span>{story.look}</span>
      </span>
    </button>
  )
}