"use client"

import Image from "next/image"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import styles from "@/components/landing/engagement.module.css"

export type CollectibleTile = {
  id: string
  label: string
  src: string
  unlocked: boolean
}

export function CollectiblesGallery({ tiles }: { tiles: readonly CollectibleTile[] }) {
  const reducedMotion = useReducedMotion()

  return (
    <div className={styles.gallery} role="list" aria-label="Keepsakes">
      {tiles.map((tile) => (
        <div
          key={tile.id}
          role="listitem"
          className={`${styles.tile} ${tile.unlocked ? "" : styles.tileLocked} ${
            tile.unlocked && !reducedMotion ? styles.tileUnlock : ""
          }`}
        >
          <Image
            src={tile.src}
            alt={tile.unlocked ? tile.label : "Locked keepsake"}
            width={120}
            height={120}
            className={styles.tileArt}
          />
          <span className={styles.tileLabel}>{tile.label}</span>
        </div>
      ))}
    </div>
  )
}