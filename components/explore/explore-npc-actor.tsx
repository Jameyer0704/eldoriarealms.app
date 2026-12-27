"use client"

import { ExploreSprite, type ExploreSpriteFacing } from "@/components/explore/explore-sprite"
import { EXPLORE_NPC_DISPLAY_HEIGHT_PX } from "@/lib/game/explore/sprite-display"
import { EXPLORE_NPC_SHEET_BY_ID } from "@/lib/world2d/models/characters/explore-world-sprites"
import styles from "./explore.module.css"

const NPC_SHEETS = EXPLORE_NPC_SHEET_BY_ID

export type ExploreNpcActorProps = {
  npcId: string
  x: number
  y: number
  facing?: "left" | "right"
  size?: number
}

export function ExploreNpcActor({
  npcId,
  x,
  y,
  facing = "left",
  size = EXPLORE_NPC_DISPLAY_HEIGHT_PX,
}: ExploreNpcActorProps) {
  const sheet = NPC_SHEETS[npcId]
  if (!sheet) return null
  const spriteFacing: ExploreSpriteFacing = facing === "right" ? "right" : "left"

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
      <ExploreSprite sheet={sheet} facing={spriteFacing} displayHeightPx={size} />
    </div>
  )
}
