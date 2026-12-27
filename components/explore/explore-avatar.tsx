"use client"

import { HarborSprite } from "@/components/character/harbor-sprite"
import { ExploreSprite, type ExploreSpriteFacing } from "@/components/explore/explore-sprite"
import { EXPLORE_PLAYER_DISPLAY_HEIGHT_PX } from "@/lib/game/explore/start-clearance"
import { cn } from "@/lib/utils"
import styles from "./explore.module.css"

export type ExploreAvatarProps = {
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

function facingToSprite(facing: "left" | "right"): ExploreSpriteFacing {
  return facing === "left" ? "left" : "right"
}

export function ExploreAvatar({
  x,
  y,
  facing = "right",
  walking = false,
  reducedMotion = false,
  look,
  ancestry,
  size = EXPLORE_PLAYER_DISPLAY_HEIGHT_PX,
  useSheetSprite = true,
  className,
}: ExploreAvatarProps) {
  return (
    <div
      className={cn(
        styles.avatar,
        walking && !reducedMotion ? styles.avatarWalking : null,
        reducedMotion ? styles.avatarReducedMotion : null,
        className,
      )}
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        zIndex: Math.round(y * 1000),
      }}
      data-facing={facing}
      data-testid="explore-avatar"
    >
      <div className={styles.spriteShadow} aria-hidden />
      {useSheetSprite ? (
        <ExploreSprite
          sheet="avatar-player"
          facing={facingToSprite(facing)}
          displayHeightPx={size}
          walking={walking}
          reducedMotion={reducedMotion}
        />
      ) : (
        <HarborSprite actor="hero" look={look} ancestry={ancestry} size={size} />
      )}
    </div>
  )
}