"use client"

import dynamic from "next/dynamic"
import type { Ref } from "react"
import { ExploreSprite } from "@/components/explore/explore-sprite"
import { cn } from "@/lib/utils"
import styles from "./explore.module.css"

const HarborSprite = dynamic(() => import("@/components/character/harbor-sprite").then((m) => m.HarborSprite), {
  loading: () => null,
})

export function avatarTrackStyle(x: number, y: number) {
  return {
    transform: `translate3d(${x * 100}%, ${y * 100}%, 0)`,
    zIndex: Math.round(y * 1000),
  }
}

export type ExploreAvatarProps = {
  ref?: Ref<HTMLDivElement>
  x: number
  y: number
  facing?: "left" | "right"
  walking?: boolean
  reducedMotion?: boolean
  look?: string
  ancestry?: string
  size?: number
  useSheetSprite?: boolean
  className?: string
}

export function ExploreAvatar({
  ref,
  x,
  y,
  facing = "right",
  walking = false,
  reducedMotion = false,
  look,
  ancestry,
  size = 56,
  useSheetSprite = true,
  className,
}: ExploreAvatarProps) {
  return (
    <div ref={ref} className={styles.avatarTrack} style={avatarTrackStyle(x, y)}>
      <div
        className={cn(
          styles.avatar,
          walking && !reducedMotion ? styles.avatarWalking : null,
          className,
        )}
        data-facing={facing}
        data-testid="explore-avatar"
      >
        <div className={styles.spriteShadow} aria-hidden />
        {useSheetSprite ? (
          <ExploreSprite
            sheet="avatar-player"
            facing={facing}
            displayHeightPx={size}
            walking={walking}
            reducedMotion={reducedMotion}
          />
        ) : (
          <HarborSprite actor="hero" look={look} ancestry={ancestry} size={size} />
        )}
      </div>
    </div>
  )
}