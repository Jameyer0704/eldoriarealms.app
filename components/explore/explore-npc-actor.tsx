"use client"

import { ExploreSprite, type ExploreSpriteFacing } from "@/components/explore/explore-sprite"
import styles from "./explore.module.css"

const NPC_SHEETS = {
  "ysra-venn": "npc-ysra-venn",
} as const

export type ExploreNpcActorProps = {
  npcId: string
  x: number
  y: number
  facing?: "left" | "right"
  size?: number
}

export function ExploreNpcActor({ npcId, x, y, facing = "left", size = 52 }: ExploreNpcActorProps) {
  const sheet = NPC_SHEETS[npcId as keyof typeof NPC_SHEETS]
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