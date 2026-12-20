import { LOGICAL_TILE_PX, PLAYER_BODY_HEIGHT, PLAYER_BODY_WIDTH } from "@/lib/world2d/constants"
import { isWalkableTile } from "@/lib/world2d/collision-grid"
import type { CollisionGrid } from "@/lib/world2d/types"

export type CollisionRect = { x: number; y: number; width: number; height: number }

export type TiledLayerLike = {
  name?: string
  type?: string
  width?: number
  height?: number
  data?: number[]
}

/** Non-zero gids on the Tiled `collision` layer block movement. */
export function collisionGridFromLayerData(
  data: number[],
  cols: number,
  rows: number,
): CollisionGrid {
  const walkable: boolean[][] = []
  for (let row = 0; row < rows; row++) {
    const line: boolean[] = []
    for (let col = 0; col < cols; col++) {
      const gid = data[row * cols + col] ?? 0
      line.push(gid === 0)
    }
    walkable.push(line)
  }
  return { cols, rows, walkable }
}

export function collisionGridFromTiledLayer(layer: TiledLayerLike | null | undefined): CollisionGrid | null {
  if (!layer?.data || !layer.width || !layer.height) return null
  return collisionGridFromLayerData(layer.data, layer.width, layer.height)
}

/** Merge blocked tiles into rectangles so Arcade needs far fewer static bodies. */
export function mergeBlockedRects(
  grid: CollisionGrid,
  tilePx = LOGICAL_TILE_PX,
): CollisionRect[] {
  const visited = Array.from({ length: grid.rows }, () => Array.from({ length: grid.cols }, () => false))
  const rects: CollisionRect[] = []

  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      if (visited[row]![col] || isWalkableTile(grid, col, row)) continue
      let width = 1
      while (
        col + width < grid.cols &&
        !visited[row]![col + width] &&
        !isWalkableTile(grid, col + width, row)
      ) {
        width++
      }
      let height = 1
      grow: while (row + height < grid.rows) {
        for (let c = 0; c < width; c++) {
          if (visited[row + height]![col + c] || isWalkableTile(grid, col + c, row + height)) {
            break grow
          }
        }
        height++
      }
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) visited[row + r]![col + c] = true
      }
      rects.push({
        x: col * tilePx,
        y: row * tilePx,
        width: width * tilePx,
        height: height * tilePx,
      })
    }
  }
  return rects
}

export function playerBodyAabb(feetX: number, feetY: number): CollisionRect {
  return {
    x: feetX - PLAYER_BODY_WIDTH / 2,
    y: feetY - PLAYER_BODY_HEIGHT,
    width: PLAYER_BODY_WIDTH,
    height: PLAYER_BODY_HEIGHT,
  }
}

export function bodyHitsBlocked(
  grid: CollisionGrid,
  feetX: number,
  feetY: number,
  tilePx = LOGICAL_TILE_PX,
): boolean {
  const body = playerBodyAabb(feetX, feetY)
  const minCol = Math.floor(body.x / tilePx)
  const maxCol = Math.floor((body.x + body.width - 0.001) / tilePx)
  const minRow = Math.floor(body.y / tilePx)
  const maxRow = Math.floor((body.y + body.height - 0.001) / tilePx)
  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      if (!isWalkableTile(grid, col, row)) return true
    }
  }
  return false
}

/** Tile under the player's feet. The 0.001 inset keeps a bottom-edge stand on the tile above. */
export function feetTile(
  feetX: number,
  feetY: number,
  tilePx = LOGICAL_TILE_PX,
): { col: number; row: number } {
  return {
    col: Math.floor(feetX / tilePx),
    row: Math.floor((feetY - 0.001) / tilePx),
  }
}

export function feetStepBlocked(
  grid: CollisionGrid,
  feetX: number,
  feetY: number,
  tilePx = LOGICAL_TILE_PX,
): boolean {
  const tile = feetTile(feetX, feetY, tilePx)
  if (!isWalkableTile(grid, tile.col, tile.row)) return true
  return bodyHitsBlocked(grid, feetX, feetY, tilePx)
}

/**
 * Axis-separated WASD/arcade clamp. A step whose dest tile is blocked is refused;
 * the open axis can still slide along the wall, water, or building.
 */
export function clampFeetMove(
  grid: CollisionGrid,
  from: { x: number; y: number },
  to: { x: number; y: number },
  tilePx = LOGICAL_TILE_PX,
): { x: number; y: number; blockedX: boolean; blockedY: boolean } {
  let x = to.x
  let y = from.y
  let blockedX = false
  if (feetStepBlocked(grid, x, y, tilePx)) {
    x = from.x
    blockedX = true
  }
  y = to.y
  let blockedY = false
  if (feetStepBlocked(grid, x, y, tilePx)) {
    y = from.y
    blockedY = true
  }
  return { x, y, blockedX, blockedY }
}

/** Axis-separated slide against blocked tiles. Used by tests and as a physics fallback. */
export function resolveMoveAgainstGrid(
  grid: CollisionGrid,
  from: { x: number; y: number },
  velocity: { x: number; y: number },
  dtSeconds: number,
  tilePx = LOGICAL_TILE_PX,
): { x: number; y: number; blockedX: boolean; blockedY: boolean } {
  return clampFeetMove(
    grid,
    from,
    { x: from.x + velocity.x * dtSeconds, y: from.y + velocity.y * dtSeconds },
    tilePx,
  )
}
