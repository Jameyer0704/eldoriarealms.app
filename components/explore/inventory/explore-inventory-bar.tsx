"use client"

import { useId } from "react"

import styles from "@/components/explore/inventory/explore-inventory.module.css"
import { catalogItemById } from "@/lib/game/items/catalog"
import type { InventoryStackRow } from "@/lib/game/items/types"
import { formatGoldLabel } from "@/lib/game/gold-label"

export type ExploreInventoryBarProps = {
  open: boolean
  onToggle: () => void
  goldGp: number
  stacks: InventoryStackRow[]
}

export function ExploreInventoryBar({ goldGp, stacks, open, onToggle }: ExploreInventoryBarProps) {
  const id = useId()
  const hasItems = stacks.some((s) => s.quantity > 0)

  return (
    <>
      <div className={styles.bar}>
        <span className={styles.gold}>{formatGoldLabel(goldGp)}</span>
        <button
          type="button"
          className={styles.satchelButton}
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={onToggle}
        >
          Satchel{hasItems ? ` · ${stacks.reduce((n, s) => n + s.quantity, 0)}` : ""}
        </button>
      </div>
      {open ? (
        <div id={id} className={styles.drawer} role="region" aria-label="Satchel">
          <h4>Satchel</h4>
          {!hasItems ? (
            <p className={styles.empty}>Your satchel is light</p>
          ) : (
            stacks.map((row) => {
              const item = catalogItemById(row.itemId)
              return (
                <div key={row.itemId} className={styles.stackRow}>
                  <span>{item?.name ?? row.itemId}</span>
                  <span>×{row.quantity}</span>
                </div>
              )
            })
          )}
        </div>
      ) : null}
    </>
  )
}