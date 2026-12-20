import type { WorldRegionWarp } from "@/lib/world2d/types"

/** Pick an atlas frame for a warp / edge tile (door links use the same frames). */
export function exitArrowFrameForTile(
  tileX: number,
  tileY: number,
  cols: number,
  rows: number,
): string {
  if (tileY >= rows - 2) return "exit-arrow-down"
  if (tileY <= 1) return "exit-arrow-up"
  if (tileX <= 1) return "exit-arrow-left"
  if (tileX >= cols - 2) return "exit-arrow-right"
  return "exit-arrow-up"
}

export function exitArrowFrameForWarp(warp: WorldRegionWarp, cols: number, rows: number): string {
  return exitArrowFrameForTile(warp.tileX, warp.tileY, cols, rows)
}

/** Pixel offset for a readable destination label beside the arrow glyph. */
export function exitArrowLabelOffset(
  frame: string,
  scale: number,
): { x: number; y: number; align: "center" | "left" | "right" } {
  const px = 18 * scale
  switch (frame) {
    case "exit-arrow-up":
      return { x: 0, y: -px, align: "center" }
    case "exit-arrow-down":
      return { x: 0, y: px, align: "center" }
    case "exit-arrow-left":
      return { x: -px, y: 0, align: "right" }
    case "exit-arrow-right":
      return { x: px, y: 0, align: "left" }
    default:
      return { x: 0, y: px, align: "center" }
  }
}

export function shortenExitLabel(label: string, max = 28): string {
  const trimmed = label.trim()
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, max - 1)}…`
}