"use client"

import { LocationParallax } from "@/components/world/location-parallax"
import { locationSlugFromLabel } from "@/components/world/location-assets"
import { RoomActionChips, type RoomActionChip } from "@/components/world/room-action-chips"
import { RoomExitChips, type RoomExitChip } from "@/components/world/room-exit-chips"
import { RoomHeader } from "@/components/world/room-header"
import { RoomPresence } from "@/components/world/room-presence"
import tokens from "@/components/world/world-tokens.module.css"
import styles from "@/components/world/room-chrome.module.css"
import type { TimeOfDay } from "@/lib/game/world-clock"
import { cn } from "@/lib/utils"

export type WorldRoomSceneProps = {
  locationName: string
  timeOfDay?: TimeOfDay | string
  presenceNames?: string[]
  actions?: RoomActionChip[]
  exits?: RoomExitChip[]
  mobile?: boolean
  streaming?: boolean
  showArrival?: boolean
  onAction?: (id: string) => void
  onExit?: (id: string) => void
  className?: string
  /** Slot for narration/choices between presence and chips (mobile order). */
  children?: React.ReactNode
}

export function WorldRoomScene({
  locationName,
  timeOfDay = "dusk",
  presenceNames = [],
  actions = [],
  exits = [],
  mobile = true,
  streaming = false,
  showArrival = false,
  onAction,
  onExit,
  className,
  children,
}: WorldRoomSceneProps) {
  const slug = locationSlugFromLabel(locationName)
  const arrival = showArrival ? `You arrive at ${locationName}.` : null

  return (
    <article
      className={cn(tokens.shell, styles.roomStack, className)}
      data-testid="world-room-scene"
      style={{ maxWidth: "100%" }}
    >
      <div style={{ position: "relative", width: "100%" }}>
        <LocationParallax
          locationSlug={slug}
          timeOfDay={timeOfDay}
          mobile={mobile}
          arrivalCaption={arrival}
        />
        <div className={styles.overlayHeader}>
          <RoomHeader locationName={locationName} timeOfDay={timeOfDay} />
          <RoomPresence names={presenceNames} />
        </div>
      </div>
      {children}
      <RoomActionChips actions={actions} disabled={streaming} onAction={onAction} />
      <RoomExitChips exits={exits} onExit={onExit} />
    </article>
  )
}