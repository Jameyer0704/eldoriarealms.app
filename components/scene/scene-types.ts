import type { PortraitMood, TimeOfDay } from "@/lib/art/eldoria-plates"
import type { ReactNode } from "react"

export type { PortraitMood, TimeOfDay }

export type LocationPlateVariant = "day" | "dusk" | "night"

/** Parallax stack (bg opaque; mid/fg optional until layer cut-outs ship). */
export interface SceneLayerSet {
  /** Unillustrated, narrator-named locations retain the stage backdrop. */
  bg: string | null
  mobileBg?: string
  mid?: string | null
  fg?: string | null
}

export type AmbientPresetId =
  | "none"
  | "water-shimmer"
  | "fog-low"
  | "lantern-flicker"
  | "candle-flicker"
  | "light-shafts"
  | "dust-motes"
  | "petals-falling"
  | "fireflies"
  | "star-twinkle"
  | "banner-sway"

export interface SceneStageProps {
  /** Kebab slug, e.g. `harbor-docks`. */
  locationSlug: string
  /** Plate lighting bucket for this view. */
  plateVariant: LocationPlateVariant
  /** Optional explicit layer URLs; defaults from cartoon plates (bg only until mid/fg assets). */
  layers?: SceneLayerSet
  /** Use 9:16 mobile crop plates on narrow viewports. */
  preferMobilePlate?: boolean
  /** When `auto`, picks preset from location + variant (batch-09 table). */
  ambient?: AmbientPresetId | "auto"
  /** Honors system reduced motion when omitted. */
  reducedMotion?: boolean
  /** Pause parallax/ambient when offscreen or tab hidden. */
  pauseWhenHidden?: boolean
  className?: string
  /** Character portraits layered above the plate (bottom-anchored). */
  children?: ReactNode
  /** Shows loading shimmer pill (batch-09 §1.6). */
  loading?: boolean
  loadingLabel?: string
}

export interface ScenePortraitProps {
  /** Current mood portrait URL. */
  src: string
  mood: PortraitMood
  /** Optional eyes-closed overlay for blink (batch-09 §4.3). */
  blinkSrc?: string | null
  reducedMotion?: boolean
  /** Speaking / focus — blinks continue. */
  speaking?: boolean
  className?: string
  alt?: string
}