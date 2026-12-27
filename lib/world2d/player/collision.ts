import { LOGICAL_TILE_PX, PLAYER_BODY_HEIGHT, PLAYER_BODY_WIDTH } from "@/lib/world2d/constants"
import { isWalkableTile } from "@/lib/world2d/collision-grid"
import type { CollisionGrid } from "@/lib/world2d/types"

/** Skin so a 32px body can walk 32px corridors without catching on neighbor walls. */
export const COLLISION_BODY_WIDTH = PLAYER_BODY_WIDTH - 8
export const COLLISION_BODY_HEIGHT = PLAYER_BODY_HEIGHT - 2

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
    x: feetX - COLLISION_BODY_WIDTH / 2,
    y: feetY - COLLISION_BODY_HEIGHT,
    width: COLLISION_BODY_WIDTH,
    height: COLLISION_BODY_HEIGHT,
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

function sweepAxis(
  grid: CollisionGrid,
  from: { x: number; y: number },
  to: { x: number; y: number },
  tilePx: number,
): { x: number; y: number; blocked: boolean } {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const dist = Math.hypot(dx, dy)
  if (dist === 0) {
    return { x: from.x, y: from.y, blocked: feetStepBlocked(grid, from.x, from.y, tilePx) }
  }
  const steps = Math.max(1, Math.ceil(dist / Math.max(1, tilePx / 8)))
  let last = { x: from.x, y: from.y }
  if (feetStepBlocked(grid, from.x, from.y, tilePx)) {
    // Allow leaving a blocked start, but never skip a blocked tile after that.
  }
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (dx * i) / steps
    const y = from.y + (dy * i) / steps
    if (feetStepBlocked(grid, x, y, tilePx)) {
      return { x: last.x, y: last.y, blocked: true }
    }
    last = { x, y }
  }
  return { x: to.x, y: to.y, blocked: false }
}

/**
 * Axis-separated WASD/arcade clamp. Each axis is swept so a long step cannot
 * jump a blocked tile; the open axis can still slide along the wall, water, or building.
 */
export function clampFeetMove(
  grid: CollisionGrid,
  from: { x: number; y: number },
  to: { x: number; y: number },
  tilePx = LOGICAL_TILE_PX,
): { x: number; y: number; blockedX: boolean; blockedY: boolean } {
  const sweptX = sweepAxis(grid, from, { x: to.x, y: from.y }, tilePx)
  const sweptY = sweepAxis(grid, { x: sweptX.x, y: from.y }, { x: sweptX.x, y: to.y }, tilePx)
  return {
    x: sweptX.x,
    y: sweptY.y,
    blockedX: sweptX.blocked,
    blockedY: sweptY.blocked,
  }
}

/** Axis-separated slide against blocked tiles. Used by tests and as a physics fallback. */
/**
 * If the player is overlapping a blocked tile, step to the nearest safe feet
 * position so movement cannot remain stuck inside a wall or water.
 */
export function unstickFeet(
  grid: CollisionGrid,
  feetX: number,
  feetY: number,
  tilePx = LOGICAL_TILE_PX,
): { x: number; y: number } {
  if (!feetStepBlocked(grid, feetX, feetY, tilePx)) return { x: feetX, y: feetY }
  const start = feetTile(feetX, feetY, tilePx)
  for (let radius = 0; radius <= 6; radius++) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== radius) continue
        const col = start.col + dc
        const row = start.row + dr
        const x = col * tilePx + tilePx / 2
        const y = row * tilePx + tilePx / 2
        if (!feetStepBlocked(grid, x, y, tilePx)) return { x, y }
      }
    }
  }
  return { x: feetX, y: feetY }
}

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
