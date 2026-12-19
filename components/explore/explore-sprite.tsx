"use client"

import { cn } from "@/lib/utils"
import styles from "./explore.module.css"

export type ExploreSpriteFacing = "down" | "up" | "left" | "right"

type SheetLayout = {
  src: string
  frameWidth: number
  frameHeight: number
  /** Column index per facing (row 0). */
  columnForFacing: Partial<Record<ExploreSpriteFacing, number>>
}

const SHEETS = {
  "avatar-player": {
    src: "/images/eldoria/cartoon/explore/sprites/avatar-player-sample-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columnForFacing: { down: 0, right: 2, up: 3, left: 1 },
  },
  "npc-ysra-venn": {
    src: "/images/eldoria/cartoon/explore/sprites/npc-ysra-venn-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columnForFacing: { down: 0, left: 2, right: 1 },
  },
} satisfies Record<string, SheetLayout>

export type ExploreSpriteProps = {
  sheet: keyof typeof SHEETS
  facing?: ExploreSpriteFacing
  displayHeightPx?: number
  walking?: boolean
  reducedMotion?: boolean
  className?: string
}

export function ExploreSprite({
  sheet,
  facing = "down",
  displayHeightPx = 56,
  walking = false,
  reducedMotion = false,
  className,
}: ExploreSpriteProps) {
  const layout = SHEETS[sheet]
  const facingMap = layout.columnForFacing as Record<ExploreSpriteFacing, number | undefined>
  const col = facingMap[facing] ?? facingMap.down ?? 0
  const mirror = facing === "left" && sheet === "avatar-player"

  const scale = displayHeightPx / layout.frameHeight
  const width = layout.frameWidth * scale
  const columns = sheet === "npc-ysra-venn" ? 3 : 4

  return (
    <div
      className={cn(styles.spriteActor, walking && !reducedMotion ? styles.avatarWalking : null, className)}
      style={{
        width,
        height: displayHeightPx,
        backgroundImage: `url(${layout.src})`,
        backgroundSize: `${layout.frameWidth * columns * scale}px ${displayHeightPx}px`,
        backgroundPosition: `-${col * layout.frameWidth * scale}px 0`,
        transform: mirror ? "scaleX(-1)" : undefined,
      }}
      role="presentation"
    />
  )
}