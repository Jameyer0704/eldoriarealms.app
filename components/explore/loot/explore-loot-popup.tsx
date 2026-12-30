"use client"

import styles from "@/components/explore/loot/explore-loot.module.css"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import { catalogItemById } from "@/lib/game/items/catalog"
import { formatGoldLabel } from "@/lib/game/gold-label"

export type LootPopupLine = {
  itemId: string
  qty: number
}

export type ExploreLootPopupProps = {
  lines: LootPopupLine[]
  goldGp?: number
  onTakeAll: () => void
  onLeave: () => void
}

export function ExploreLootPopup({ lines, goldGp, onTakeAll, onLeave }: ExploreLootPopupProps) {
  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label="Found">
      <div className={styles.panel}>
        <h3 className={styles.title}>Found</h3>
        {typeof goldGp === "number" && goldGp > 0 ? (
          <div className={styles.row}>
            <span>Gold</span>
            <span>{formatGoldLabel(goldGp)}</span>
          </div>
        ) : null}
        {lines.map((line) => {
          const item = catalogItemById(normalizeExploreItemId(line.itemId))
          return (
            <div key={line.itemId} className={styles.row}>
              <span>{item?.name ?? line.itemId}</span>
              <span>×{line.qty}</span>
            </div>
          )
        })}
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={onTakeAll}>
            Take all
          </button>
          <button type="button" className={`${styles.button} ${styles.buttonGhost}`} onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>
    </div>
  )
}

export function ExploreLootToast({ message }: { message: string }) {
  return (
    <div className={styles.toast} role="status" aria-live="polite">
      {message}
    </div>
  )
}