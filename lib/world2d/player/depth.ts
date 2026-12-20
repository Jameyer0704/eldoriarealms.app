import { LOGICAL_TILE_PX, REGION_ROWS } from "@/lib/world2d/constants"

/** Roof and canopy overlays stay above every y-sorted sprite. */
export const ABOVE_LAYER_DEPTH = 100_000

/** Legacy building and prop tiles y-sort with the player and NPCs. */
export const YSORT_TILE_LAYERS = ["buildings", "props"] as const

export function tileFeetDepth(row: number, tilePx = LOGICAL_TILE_PX): number {
  return (row + 1) * tilePx
}

export function playerDrawsBehindOccluder(playerFeetY: number, occluderFeetY: number): boolean {
  return playerFeetY < occluderFeetY
}

export function maxYSortDepth(rows = REGION_ROWS, tilePx = LOGICAL_TILE_PX): number {
  return rows * tilePx
}
