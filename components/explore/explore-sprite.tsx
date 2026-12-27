"use client"

import { cn } from "@/lib/utils"
import {
  exploreSpritePaint,
  type ExploreSpriteFacing,
  type ExploreSpriteSheet,
} from "@/lib/world2d/models/characters/explore-sheets"
import styles from "./explore.module.css"

export type { ExploreSpriteFacing, ExploreSpriteSheet }
export { exploreSpritePaint }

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
  const useWalk = walking && !reducedMotion
  const paint = exploreSpritePaint(sheet, facing, useWalk, displayHeightPx)

  return (
    <div
      className={cn(
        styles.spriteActor,
        !useWalk && !reducedMotion ? styles.spriteIdleBob : null,
        className,
      )}
      style={{
        width: paint.metrics.width,
        height: paint.metrics.height,
        backgroundImage: `url(${paint.grid.src})`,
        backgroundSize: paint.metrics.backgroundSize,
        backgroundPosition: paint.metrics.backgroundPosition,
        transform: paint.mirror ? "scaleX(-1)" : undefined,
      }}
      role="presentation"
    />
  )
}
