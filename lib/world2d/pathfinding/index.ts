import type { CollisionGrid } from "@/lib/world2d/types"
import { isWalkableTile } from "@/lib/world2d/collision-grid"

export type PathTile = { col: number; row: number }

type OpenNode = {
  col: number
  row: number
  g: number
  f: number
  parent: OpenNode | null
}

const CARDINAL: ReadonlyArray<{ dc: number; dr: number; cost: number }> = [
  { dc: 0, dr: -1, cost: 1 },
  { dc: 0, dr: 1, cost: 1 },
  { dc: -1, dr: 0, cost: 1 },
  { dc: 1, dr: 0, cost: 1 },
]

const DIAGONAL: ReadonlyArray<{ dc: number; dr: number; cost: number }> = [
  { dc: -1, dr: -1, cost: Math.SQRT2 },
  { dc: 1, dr: -1, cost: Math.SQRT2 },
  { dc: -1, dr: 1, cost: Math.SQRT2 },
  { dc: 1, dr: 1, cost: Math.SQRT2 },
]

function octile(a: PathTile, b: PathTile): number {
  const dx = Math.abs(a.col - b.col)
  const dy = Math.abs(a.row - b.row)
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)
}

function keyOf(col: number, row: number): string {
  return `${col},${row}`
}

function reconstruct(node: OpenNode): PathTile[] {
  const path: PathTile[] = []
  let cursor: OpenNode | null = node
  while (cursor) {
    path.push({ col: cursor.col, row: cursor.row })
    cursor = cursor.parent
  }
  path.reverse()
  return path
}

/**
 * A* on the collision grid. Diagonals are allowed when both adjacent cardinals
 * are walkable (no corner cutting). Returns tiles from start through goal,
 * or an empty array when the goal is blocked or unreachable.
 */
export function findPath(
  collisionGrid: CollisionGrid,
  from: PathTile,
  to: PathTile,
): PathTile[] {
  if (!isWalkableTile(collisionGrid, from.col, from.row)) return []
  if (!isWalkableTile(collisionGrid, to.col, to.row)) return []
  if (from.col === to.col && from.row === to.row) return [{ col: from.col, row: from.row }]

  const open: OpenNode[] = [
    { col: from.col, row: from.row, g: 0, f: octile(from, to), parent: null },
  ]
  const bestG = new Map<string, number>()
  bestG.set(keyOf(from.col, from.row), 0)

  while (open.length > 0) {
    let bestIndex = 0
    for (let i = 1; i < open.length; i++) {
      if (open[i]!.f < open[bestIndex]!.f) bestIndex = i
    }
    const current = open.splice(bestIndex, 1)[0]!
    if (current.col === to.col && current.row === to.row) return reconstruct(current)

    const currentKey = keyOf(current.col, current.row)
    const recorded = bestG.get(currentKey)
    if (recorded !== undefined && current.g > recorded) continue

    const neighbors = [...CARDINAL, ...DIAGONAL]
    for (const step of neighbors) {
      const ncol = current.col + step.dc
      const nrow = current.row + step.dr
      if (!isWalkableTile(collisionGrid, ncol, nrow)) continue
      if (step.dc !== 0 && step.dr !== 0) {
        if (
          !isWalkableTile(collisionGrid, current.col + step.dc, current.row) ||
          !isWalkableTile(collisionGrid, current.col, current.row + step.dr)
        ) {
          continue
        }
      }
      const g = current.g + step.cost
      const nk = keyOf(ncol, nrow)
      const prev = bestG.get(nk)
      if (prev !== undefined && prev <= g) continue
      bestG.set(nk, g)
      open.push({
        col: ncol,
        row: nrow,
        g,
        f: g + octile({ col: ncol, row: nrow }, to),
        parent: current,
      })
    }
  }

  return []
}

export function nearestWalkableTile(
  collisionGrid: CollisionGrid,
  target: PathTile,
  maxRadius = 8,
): PathTile | null {
  if (isWalkableTile(collisionGrid, target.col, target.row)) {
    return { col: target.col, row: target.row }
  }
  for (let radius = 1; radius <= maxRadius; radius++) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== radius) continue
        const col = target.col + dc
        const row = target.row + dr
        if (isWalkableTile(collisionGrid, col, row)) return { col, row }
      }
    }
  }
  return null
}
