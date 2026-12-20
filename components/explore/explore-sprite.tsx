"use client"

import { cn } from "@/lib/utils"
import styles from "./explore.module.css"

export type ExploreSpriteFacing = "down" | "up" | "left" | "right"

type SheetLayout = {
  idleSrc: string
  walkSrc: string
  frameWidth: number
  frameHeight: number
  columns: number
  /** Column index per facing (row 0). */
  columnForFacing: Partial<Record<ExploreSpriteFacing, number>>
  mirrorLeft?: boolean
}

const SHEETS = {
  "avatar-player": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/avatar-player-sample-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/avatar-player-sample-anim-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 4,
    columnForFacing: { down: 0, right: 2, up: 3, left: 1 },
    mirrorLeft: true,
  },
  "npc-ysra-venn": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-ysra-venn-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-ysra-venn-anim-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-orren-vale": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-orren-vale-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-orren-vale-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-miri": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-miri-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-miri-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-cael-maren": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-cael-maren-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-cael-maren-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-nerissa-solis": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-nerissa-solis-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-nerissa-solis-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-corwin-tamsell": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-corwin-tamsell-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-corwin-tamsell-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-pell-ashby": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-pell-ashby-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-pell-ashby-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-mara": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-mara-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-mara-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-nyx-arden": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-nyx-arden-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-nyx-arden-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
  "npc-dame-ilsa-brennick": {
    idleSrc: "/images/eldoria/cartoon/explore/sprites/npc-dame-ilsa-brennick-sheet.webp",
    walkSrc: "/images/eldoria/cartoon/explore/sprites/npc-dame-ilsa-brennick-sheet.webp",
    frameWidth: 160,
    frameHeight: 192,
    columns: 3,
    columnForFacing: { down: 0, right: 1, left: 2 },
    mirrorLeft: true,
  },
} satisfies Record<string, SheetLayout>

export type ExploreSpriteSheet = keyof typeof SHEETS

export type ExploreSpriteProps = {
  sheet: ExploreSpriteSheet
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
  const mirror = facing === "left" && layout.mirrorLeft
  const useWalk = walking && !reducedMotion
  const bgSrc = useWalk ? layout.walkSrc : layout.idleSrc

  const scale = displayHeightPx / layout.frameHeight
  const width = layout.frameWidth * scale

  return (
    <div
      className={cn(
        styles.spriteActor,
        useWalk ? styles.avatarWalking : !reducedMotion ? styles.spriteIdleBob : null,
        className,
      )}
      style={{
        width,
        height: displayHeightPx,
        backgroundImage: `url(${bgSrc})`,
        backgroundSize: `${layout.frameWidth * layout.columns * scale}px ${displayHeightPx}px`,
        backgroundPosition: `-${col * layout.frameWidth * scale}px 0`,
        transform: mirror ? "scaleX(-1)" : undefined,
      }}
      role="presentation"
    />
  )
}