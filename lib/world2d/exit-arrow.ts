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