"use client"

import { hotspotActionLabel, type StageHotspot } from "@/lib/art/stage-hotspots"
import styles from "./scene-stage.module.css"
import { cn } from "@/lib/utils"

function avoidSpeaker(hotspot: StageHotspot, speakerSide?: "left" | "right" | null) {
  if (!speakerSide) return hotspot
  if (speakerSide === "left" && hotspot.x < 0.4) return { ...hotspot, x: Math.min(0.86, hotspot.x + 0.28) }
  if (speakerSide === "right" && hotspot.x > 0.6) return { ...hotspot, x: Math.max(0.14, hotspot.x - 0.28) }
  return hotspot
}

export function HotspotLayer({
  hotspots,
  compact,
  speakerSide,
  onHotspot,
}: {
  hotspots: StageHotspot[]
  compact?: boolean
  speakerSide?: "left" | "right" | null
  onHotspot?: (id: string) => void
}) {
  if (hotspots.length === 0) return null
  const placed = compact
    ? hotspots
    : hotspots.map((hotspot) => avoidSpeaker(hotspot, speakerSide)).map((hotspot, index, rows) => {
        const clash = rows.slice(0, index).some((other) => Math.hypot(other.x - hotspot.x, other.y - hotspot.y) < 0.12)
        return clash ? { ...hotspot, y: Math.min(0.86, hotspot.y + 0.16) } : hotspot
      })

  return (
    <div
      className={cn(styles.hotspots, compact && styles.hotspotsCompact)}
      role="group"
      aria-label="Scene exits and points of interest"
    >
      {placed.map((hotspot) => {
        const inactive = hotspot.disabled || hotspot.locked
        return (
          <button
            key={hotspot.id}
            type="button"
            className={cn(
              styles.hotspot,
              hotspot.kind === "exit" && styles.hotspotExit,
              hotspot.locked && styles.hotspotLocked,
            )}
            style={compact ? undefined : { left: `${hotspot.x * 100}%`, top: `${hotspot.y * 100}%` }}
            aria-label={hotspotActionLabel(hotspot)}
            aria-disabled={inactive || undefined}
            disabled={hotspot.disabled}
            data-testid={`stage-hotspot-${hotspot.id}`}
            onClick={() => {
              if (inactive) return
              onHotspot?.(hotspot.id)
            }}
          >
            <span className={styles.hotspotPip} aria-hidden />
            <span className={styles.hotspotLabel}>{hotspot.label}</span>
          </button>
        )
      })}
    </div>
  )
}
