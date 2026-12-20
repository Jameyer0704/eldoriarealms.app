import sliceMarkersAtlas from "@/public/world/sprites/slice-markers-v1/slice-markers-atlas.json"

export const SLICE_MARKERS_ATLAS_KEY = "slice-markers"
export const SLICE_MARKERS_ATLAS_JSON = "/world/sprites/slice-markers-v1/slice-markers-atlas.json"
export const SLICE_MARKERS_ATLAS_PNG = "/world/sprites/slice-markers-v1/slice-markers-atlas.png"

/** Art px; displayed at 0.5 so the hit target is 44 logical px. */
export const SLICE_MARKER_HIT_ART_PX = 88

export type SliceMarkerVariant = "day" | "night"

type SliceMarkersAtlasFile = {
  animations: Record<string, string[]>
}

const atlas = sliceMarkersAtlas as SliceMarkersAtlasFile

export function sliceMarkerVariant(time: string | null | undefined): SliceMarkerVariant {
  return time === "dusk" || time === "night" ? "night" : "day"
}

export function doorThresholdFrame(variant: SliceMarkerVariant): string {
  return `door-threshold-${variant}`
}

export function doorIconFrame(variant: SliceMarkerVariant, locked: boolean): string {
  return locked ? `door-locked-${variant}` : `door-entrance-${variant}`
}

export function inspectMarkerFrame(variant: SliceMarkerVariant): string {
  return `inspect-${variant}`
}

export function interactSparkleAnim(variant: SliceMarkerVariant): string {
  return `interact-sparkle-${variant}`
}

export function sliceMarkerAnimations(): Array<{ key: string; frames: string[] }> {
  return Object.entries(atlas.animations).map(([key, frames]) => ({ key, frames }))
}

export function hotspotMarkerKind(hotspot: {
  type?: string
  defaultAction?: string
}): "door" | "inspect" | "interact" | null {
  if (hotspot.type === "npc") return null
  if (hotspot.type === "door" || hotspot.defaultAction === "go_through") return "door"
  if (hotspot.defaultAction === "inspect") return "inspect"
  return "interact"
}
