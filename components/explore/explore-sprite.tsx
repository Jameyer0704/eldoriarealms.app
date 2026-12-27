"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import {
  exploreSpritePaint,
  type ExploreSpriteFacing,
  type ExploreSpriteSheet,
} from "@/lib/world2d/models/characters/explore-sheets"
import styles from "./explore.module.css"

export type { ExploreSpriteFacing, ExploreSpriteSheet }
export { exploreSpritePaint }

const WALK_FRAME_MS = 140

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
  displayHeightPx = 112,
  walking = false,
  reducedMotion = false,
  className,
}: ExploreSpriteProps) {
  const useWalk = walking && !reducedMotion
  const [walkFrame, setWalkFrame] = useState(0)

  useEffect(() => {
    if (!useWalk) {
      setWalkFrame(0)
      return
    }
    const id = window.setInterval(() => {
      setWalkFrame((prev) => (prev + 1) % 4)
    }, WALK_FRAME_MS)
    return () => window.clearInterval(id)
  }, [useWalk])

  const paint = exploreSpritePaint(sheet, facing, useWalk, displayHeightPx, walkFrame)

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
      data-facing={facing}
      data-walk-frame={useWalk ? paint.cell.col : 0}
      role="presentation"
    />
  )
}
