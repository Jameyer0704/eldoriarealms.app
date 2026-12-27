"use client"

import { ExploreSprite, type ExploreSpriteFacing, type ExploreSpriteSheet } from "@/components/explore/explore-sprite"
import { EXPLORE_NPC_DISPLAY_HEIGHT_PX } from "@/lib/game/explore/start-clearance"
import styles from "./explore.module.css"

const NPC_SHEETS: Record<string, ExploreSpriteSheet> = {
  "ysra-venn": "npc-ysra-venn",
  "orren-vale": "npc-orren-vale",
  miri: "npc-miri",
  "miri-lark": "npc-miri",
  "cael-maren": "npc-cael-maren",
  "nerissa-solis": "npc-nerissa-solis",
  "nerissa-tide": "npc-nerissa-solis",
  "corwin-tamsell": "npc-corwin-tamsell",
  "pell-ashby": "npc-pell-ashby",
  mara: "npc-mara",
  "nyx-arden": "npc-nyx-arden",
  "dame-ilsa-brennick": "npc-dame-ilsa-brennick",
}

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
