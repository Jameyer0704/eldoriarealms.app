import { LOGICAL_TILE_PX, REGION_ROWS } from "@/lib/world2d/constants"
import {
  ABOVE_LAYER_DEPTH,
  maxYSortDepth,
  playerDrawsBehindOccluder,
  tileFeetDepth,
} from "@/lib/world2d/player/depth"

export { ABOVE_LAYER_DEPTH, maxYSortDepth, playerDrawsBehindOccluder, tileFeetDepth }

export const GROUND_LAYER_DEPTH = 0
export const DETAIL_LAYER_DEPTH = 1
export const COLLISION_LAYER_DEPTH = 2
export const ACTOR_DEPTH_BIAS = 0

export type World2dLayerBand = "ground" | "detail" | "decor" | "collision" | "overhead" | "above"

export function layerDepthForBand(band: World2dLayerBand): number {
  if (band === "ground") return GROUND_LAYER_DEPTH
  if (band === "detail" || band === "decor") return DETAIL_LAYER_DEPTH
  if (band === "collision") return COLLISION_LAYER_DEPTH
  return ABOVE_LAYER_DEPTH
}

/** Y-sort key for actors and props. Feet Y is the stable painter's-order value. */
export function ySortDepth(feetY: number, bias = ACTOR_DEPTH_BIAS): number {
  return feetY + bias
}

export function compareYSortDepth(aFeetY: number, bFeetY: number): number {
  return ySortDepth(aFeetY) - ySortDepth(bFeetY)
}

export function overheadDepth(): number {
  return ABOVE_LAYER_DEPTH
}

export function maxActorDepth(rows = REGION_ROWS, tilePx = LOGICAL_TILE_PX): number {
  return maxYSortDepth(rows, tilePx)
}

type DepthTarget = { y: number; setDepth?: (depth: number) => unknown; depth?: number }

/** Apply y-sort depth to actors and props. Safe to call every frame. */
export function sortActorsByDepth(actors: Iterable<DepthTarget>): void {
  for (const actor of actors) {
    const depth = ySortDepth(actor.y)
    if (actor.setDepth) actor.setDepth(depth)
    else actor.depth = depth
  }
}
