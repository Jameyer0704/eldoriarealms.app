"use client"

import { cn } from "@/lib/utils"
import styles from "./explore.module.css"

export type ExploreSpriteFacing = "down" | "up" | "left" | "right"
const profilePose = {
  "avatar-player": "right",
  "npc-ysra-venn": "left",
  "npc-orren-vale": "side",
  "npc-miri": "side",
  "npc-cael-maren": "side",
  "npc-nerissa-solis": "side",
  "npc-corwin-tamsell": "side",
  "npc-pell-ashby": "side",
  "npc-mara": "side",
  "npc-nyx-arden": "side",
  "npc-dame-ilsa-brennick": "side",
} as const

export type ExploreSpriteSheet = keyof typeof profilePose

export function npcSpriteSheet(npcId: string): ExploreSpriteSheet | undefined {
  // The Harbor cast uses Nerissa's canon ID, the sprites use her surname.
  const sheet = npcId === "nerissa-tide" ? "npc-nerissa-solis" : `npc-${npcId}`
  return Object.hasOwn(profilePose, sheet) ? sheet as ExploreSpriteSheet : undefined
}

export type ExploreSpriteProps = {
  sheet: ExploreSpriteSheet
  facing?: ExploreSpriteFacing
  displayHeightPx?: number
  walking?: boolean
  reducedMotion?: boolean
  className?: string
}

// Each shipped frame is 160 × 192. Only fetch the pose on screen. The NPC
// profiles face left, whereas the player's profile faces right.
function spriteFrame(sheet: ExploreSpriteSheet, facing: ExploreSpriteFacing, walking: boolean) {
  const player = sheet === "avatar-player"
  const profile = facing === "left" || facing === "right"
  const name = player ? "avatar-player-sample" : sheet
  const side = profilePose[sheet]
  const pose = profile ? side : player ? facing : "down"
  const stride = profile ? "side" : pose
  const frame = walking ? `walk-${stride}-1` : `idle-${pose}`
  return {
    src: `/images/eldoria/cartoon/explore/sprites/${name}-${frame}.webp`,
    mirror: facing === (player ? "left" : "right"),
  }
}

export function ExploreSprite({
  sheet,
  facing = "down",
  displayHeightPx = 56,
  walking = false,
  reducedMotion = false,
  className,
}: ExploreSpriteProps) {
  const { src, mirror } = spriteFrame(sheet, facing, walking && !reducedMotion)
  return (
    <div
      className={cn(styles.spriteActor, !walking && !reducedMotion && styles.spriteIdleBob, className)}
      style={{
        width: (160 / 192) * displayHeightPx,
        height: displayHeightPx,
        backgroundImage: `url(${src})`,
        backgroundSize: "contain",
        scale: mirror ? "-1 1" : undefined,
      }}
      role="presentation"
    />
  )
}
