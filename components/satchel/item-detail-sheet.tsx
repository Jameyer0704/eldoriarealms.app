"use client"

import { ItemIcon } from "@/components/items"
import { KIND_LABELS } from "@/lib/content/story-items"
import { normalizeItemRarity } from "@/lib/game/item-icons"
import {
  keepsakeFromLine,
  questBadgeLine,
  storyItemFromRow,
} from "@/lib/game/story-item-inventory"
import type { InventoryItem } from "@/lib/types"
import styles from "./satchel.module.css"

function formatRarity(rarity: string | null | undefined): string {
  const key = normalizeItemRarity(rarity)
  return key.replaceAll("_", " ")
}

export function ItemDetailSheet({
  row,
  questTitle,
  onGive,
  onUse,
  onInspect,
  inspectOnly,
  rail,
}: {
  row: InventoryItem
  questTitle?: string
  onGive?: () => void
  onUse?: () => void
  onInspect?: () => void
  inspectOnly?: boolean
  /** Desktop side-rail presentation (no mobile sheet chrome). */
  rail?: boolean
}) {
  const story = storyItemFromRow(row)
  if (!story) return null
  const from = keepsakeFromLine(story)
  const badge = questBadgeLine(story, questTitle)

  const shellClass = rail ? `${styles.sheet} ${styles.sheetRail}` : styles.sheet

  return (
    <article className={shellClass} aria-label={`Inspect ${story.name}`}>
      <div className={styles.detailIconRow}>
        <ItemIcon storyItemId={story.id} kind={story.kind} size={96} priority />
      </div>
      <h4 className={styles.sheetTitle}>{story.name}</h4>
      <p className={styles.meta}>
        <span className={styles.metaKind}>{KIND_LABELS[story.kind]}</span>
        {row.rarity ? ` · ${formatRarity(row.rarity)}` : ""}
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