import {
  LOGICAL_TILE_PX,
  REGION_COLS,
  REGION_ROWS,
  SCENE_COLS,
  SCENE_ROWS,
} from "@/lib/world2d/constants"
import type { CollisionGrid } from "@/lib/world2d/types"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS } from "@/lib/game/explore/schema"

export function emptyRegionCollision(): CollisionGrid {
  return {
    cols: REGION_COLS,
    rows: REGION_ROWS,
    walkable: Array.from({ length: REGION_ROWS }, () =>
      Array.from({ length: REGION_COLS }, () => false),
    ),
  }
}

/** Explore ASCII grid: `.` walkable, `#` blocked. */
export function collisionGridFromWalkable(walkable: string[]): CollisionGrid {
  const rows = walkable.length
  const cols = walkable[0]?.length ?? SCENE_COLS
  const grid: boolean[][] = []
  for (let row = 0; row < rows; row++) {
    grid[row] = []
    for (let col = 0; col < cols; col++) {
      grid[row]![col] = walkable[row]?.[col] === "."
    }
  }
  return { cols, rows, walkable: grid }
}

export function stampWalkableOntoRegion(
  region: CollisionGrid,
  walkable: string[],
  chunkX: number,
  chunkY: number,
): CollisionGrid {
  const next = region.walkable.map((row) => [...row])
  const baseCol = chunkX * SCENE_COLS
  const baseRow = chunkY * SCENE_ROWS
  for (let row = 0; row < walkable.length; row++) {
    const line = walkable[row] ?? ""
    for (let col = 0; col < line.length; col++) {
      const tx = baseCol + col
      const ty = baseRow + row
      if (ty >= region.rows || tx >= region.cols) continue
      if (line[col] === ".") next[ty]![tx] = true
    }
  }
  return { cols: region.cols, rows: region.rows, walkable: next }
}

export function isWalkableTile(grid: CollisionGrid, col: number, row: number): boolean {
  if (row < 0 || col < 0 || row >= grid.rows || col >= grid.cols) return false
  return grid.walkable[row]?.[col] === true
}

export function normPointToSceneTile(x: number, y: number): { col: number; row: number } {
  const col = Math.min(SCENE_COLS - 1, Math.max(0, Math.floor(x * SCENE_COLS)))
  const row = Math.min(SCENE_ROWS - 1, Math.max(0, Math.floor(y * SCENE_ROWS)))
  return { col, row }
}

export function sceneTileToRegionTile(
  col: number,
  row: number,
  chunkX: number,
  chunkY: number,
): { tileX: number; tileY: number } {
  return { tileX: chunkX * SCENE_COLS + col, tileY: chunkY * SCENE_ROWS + row }
}

export function standAtToRegionTile(
  x: number,
  y: number,
  chunkX: number,
  chunkY: number,
): { standTileX: number; standTileY: number; tileX: number; tileY: number } {
  const { col, row } = normPointToSceneTile(x, y)
  const { tileX, tileY } = sceneTileToRegionTile(col, row, chunkX, chunkY)
  return { standTileX: tileX, standTileY: tileY, tileX, tileY }
}

export function validateWalkableDimensions(walkable: string[]): boolean {
  return walkable.length === EXPLORE_WALK_ROWS && walkable.every((line) => line.length === EXPLORE_WALK_COLS)
}

export function assertSpawnOnWalkable(grid: CollisionGrid, tileX: number, tileY: number): void {
  if (!isWalkableTile(grid, tileX, tileY)) {
    throw new Error(`world2d_spawn_blocked:${tileX},${tileY}`)
  }
}

/** World pixel center of a tile (logical px). */
export function tileCenterPx(tileX: number, tileY: number): { x: number; y: number } {
  return {
    x: tileX * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
    y: tileY * LOGICAL_TILE_PX + LOGICAL_TILE_PX / 2,
  }
}