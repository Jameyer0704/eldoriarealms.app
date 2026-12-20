"use client"

import type { StoryItem } from "@/lib/content/story-items"
import { normalizeItemRarity, type ItemRarityKey } from "@/lib/game/item-icons"
import type { InventoryItem } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ItemIcon } from "./item-icon"
import { KindBadge } from "./kind-badge"
import styles from "./satchel.module.css"
import itemStyles from "./satchel-items.module.css"

function rarityClass(rarity: ItemRarityKey): string {
  switch (rarity) {
    case "uncommon":
      return styles.rarityUncommon
    case "rare":
      return styles.rarityRare
    case "very_rare":
      return styles.rarityVeryRare
    case "legendary":
      return styles.rarityLegendary
    default:
      return styles.rarityCommon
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
        styles.tile,
        rarityClass(rarity),
        rarity !== "common" && rarity !== "uncommon" && styles.tileGlow,
        arriving && styles.tilePop,
        arriving && rarity === "legendary" && styles.tileLegendaryPulse,
      )}
      disabled={disabled}
      onClick={onSelect}
      aria-label={`${story.name}, ${row.quantity > 1 ? `quantity ${row.quantity}` : "quantity 1"}`}
    >
      {row.quantity > 1 && (
        <span className={styles.qty} aria-hidden>
          ×{row.quantity}
        </span>
      )}
      <div className={styles.iconWrap}>
        <ItemIcon storyItemId={story.id} kind={story.kind} size={64} />
        {bossDrop && (
          <span className={itemStyles.bossCrown} aria-hidden title="Boss drop">
            👑
          </span>
        )}
      </div>
      <span className={styles.name}>{name}</span>
      <KindBadge kind={story.kind} className={styles.tileKind} />
      {questRibbon && (
        <span className={styles.tileRibbon}>{questRibbon}</span>
      )}
      <span className={styles.tileHover} aria-hidden>
        <strong>{story.name}</strong>
        <span>{story.look}</span>
      </span>
    </button>
  )
}