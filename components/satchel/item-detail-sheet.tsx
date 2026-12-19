"use client"

import { KIND_LABELS } from "@/lib/content/story-items"
import {
  keepsakeFromLine,
  questBadgeLine,
  storyItemFromRow,
} from "@/lib/game/story-item-inventory"
import type { InventoryItem } from "@/lib/types"
import styles from "./satchel.module.css"

export function ItemDetailSheet({
  row,
  questTitle,
  onGive,
  onUse,
  onInspect,
  inspectOnly,
}: {
  row: InventoryItem
  questTitle?: string
  onGive?: () => void
  onUse?: () => void
  onInspect?: () => void
  inspectOnly?: boolean
}) {
  const story = storyItemFromRow(row)
  if (!story) return null
  const from = keepsakeFromLine(story)
  const badge = questBadgeLine(story, questTitle)
  const kindClass =
    story.kind === "gift"
      ? styles.kindGift
      : story.kind === "keepsake"
        ? styles.kindKeepsake
        : story.kind === "gear"
          ? styles.kindGear
          : story.kind === "consumable"
            ? styles.kindConsumable
            : styles.kindRelic

  return (
    <article className={styles.sheet} aria-label={`Inspect ${story.name}`}>
      <h4 className={styles.sheetTitle}>{story.name}</h4>
      <p className={`${styles.meta} ${kindClass}`}>
        {KIND_LABELS[story.kind]}
        {row.rarity ? ` · ${row.rarity.replaceAll("_", " ")}` : ""}
      </p>
      <p className={styles.body}>{story.look}</p>
      <p className={styles.body}>{story.story}</p>
      {from && <p className={styles.meta}>{from}</p>}
      {badge && <p className={styles.ribbon}>{badge}</p>}
      <div className={styles.actions}>
        {onInspect && (
          <button type="button" className={styles.btn} onClick={onInspect}>
            Inspect
          </button>
        )}
        {!inspectOnly && story.use && onUse && (
          <button type="button" className={styles.btn} onClick={onUse}>
            Use
          </button>
        )}
        {!inspectOnly && story.giftable && onGive && (
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onGive}>
            Give
          </button>
        )}
      </div>
    </article>
  )
}