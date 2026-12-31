"use client"

import { useEffect, useRef } from "react"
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
  const nodeRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const paint = exploreSpritePaint(sheet, facing, useWalk, displayHeightPx, frameRef.current)

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return
    const apply = (frame: number) => {
      const next = exploreSpritePaint(sheet, facing, useWalk, displayHeightPx, frame)
      node.style.width = `${next.metrics.width}px`
      node.style.height = `${next.metrics.height}px`
      node.style.backgroundImage = `url(${next.grid.src})`
      node.style.backgroundSize = next.metrics.backgroundSize
      node.style.backgroundPosition = next.metrics.backgroundPosition
      node.style.transform = next.mirror ? "scaleX(-1)" : ""
      node.dataset.facing = facing
      node.dataset.walkFrame = String(useWalk ? next.cell.col : 0)
    }
    if (!useWalk) {
      frameRef.current = 0
      apply(0)
      return
    }
    const id = window.setInterval(() => {
      frameRef.current = (frameRef.current + 1) % 4
      apply(frameRef.current)
    }, WALK_FRAME_MS)
    return () => window.clearInterval(id)
  }, [displayHeightPx, facing, sheet, useWalk])

  return (
    <div
      ref={nodeRef}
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
