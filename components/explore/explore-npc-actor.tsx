"use client"

import { memo } from "react"
import { ExploreSprite, npcSpriteSheet } from "@/components/explore/explore-sprite"
import styles from "./explore.module.css"

export type ExploreNpcActorProps = {
  npcId: string
  x: number
  y: number
  facing?: "left" | "right"
  size?: number
}

export const ExploreNpcActor = memo(function ExploreNpcActor({ npcId, x, y, facing = "left", size = 52 }: ExploreNpcActorProps) {
  const sheet = npcSpriteSheet(npcId)
  if (!sheet) return null

  return (
    <div
      className={styles.npcActor}
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        zIndex: Math.round(y * 1000) - 1,
      }}
      aria-hidden
    >
      <div className={styles.spriteShadow} />
      <ExploreSprite sheet={sheet} facing={facing} displayHeightPx={size} />
    </div>
  )
})
