import {
  EXPLORE_WALK_COLS,
  EXPLORE_WALK_ROWS,
  isWalkableCell,
  normToWalkCell,
} from "@/lib/game/explore/walk-grid"

export type NormPoint = { x: number; y: number }
export type GridCell = { row: number; col: number }

const SQRT2 = Math.SQRT2

export function cellCenterNorm(row: number, col: number): NormPoint {
  return {
    x: (col + 0.5) / EXPLORE_WALK_COLS,
    y: (row + 0.5) / EXPLORE_WALK_ROWS,
  }
}

export function snapToNearestWalkable(walkable: string[], x: number, y: number): NormPoint {
  const goal = normToWalkCell(x, y)
  if (isWalkableCell(walkable, goal.row, goal.col)) {
    return cellCenterNorm(goal.row, goal.col)
  }

  let best: GridCell | null = null
  let bestDist = Number.POSITIVE_INFINITY
  for (let row = 0; row < EXPLORE_WALK_ROWS; row++) {
    for (let col = 0; col < EXPLORE_WALK_COLS; col++) {
      if (!isWalkableCell(walkable, row, col)) continue
      const dist = (row - goal.row) ** 2 + (col - goal.col) ** 2
      if (dist < bestDist) {
        bestDist = dist
        best = { row, col }
      }
    }
  }
  if (!best) return cellCenterNorm(goal.row, goal.col)
  return cellCenterNorm(best.row, best.col)
}

export function findWalkPath(walkable: string[], from: NormPoint, to: NormPoint): NormPoint[] {
  const start = normToWalkCell(from.x, from.y)
  const goalCell = normToWalkCell(to.x, to.y)
  const goal = isWalkableCell(walkable, goalCell.row, goalCell.col)
    ? goalCell
    : nearestWalkableCell(walkable, goalCell)
  if (!goal) return [snapToNearestWalkable(walkable, from.x, from.y)]

  const pathCells = astar(walkable, start, goal)
  if (!pathCells.length) {
    return [snapToNearestWalkable(walkable, from.x, from.y)]
  }
  return pathCells.map((c) => cellCenterNorm(c.row, c.col))
}

function nearestWalkableCell(walkable: string[], near: GridCell): GridCell | null {
  const q: GridCell[] = [near]
  const seen = new Set<string>()
  const key = (r: number, c: number) => `${r},${c}`
  seen.add(key(near.row, near.col))
  let qi = 0
  while (qi < q.length) {
    const cur = q[qi++]!
    if (isWalkableCell(walkable, cur.row, cur.col)) return cur
    for (const [dr, dc] of CARDINAL) {
      const nr = cur.row + dr
      const nc = cur.col + dc
      const k = key(nr, nc)
      if (seen.has(k)) continue
      if (nr < 0 || nr >= EXPLORE_WALK_ROWS || nc < 0 || nc >= EXPLORE_WALK_COLS) continue
      seen.add(k)
      q.push({ row: nr, col: nc })
    }
  }
  return null
}

const CARDINAL: Array<[number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

const NEIGHBORS: Array<[number, number, number]> = [
  [-1, 0, 1],
  [1, 0, 1],
  [0, -1, 1],
  [0, 1, 1],
  [-1, -1, SQRT2],
  [-1, 1, SQRT2],
  [1, -1, SQRT2],
  [1, 1, SQRT2],
]

function astar(walkable: string[], start: GridCell, goal: GridCell): GridCell[] {
  if (!isWalkableCell(walkable, start.row, start.col)) {
    const snapped = nearestWalkableCell(walkable, start)
    if (!snapped) return []
    start = snapped
  }
  const startKey = cellKey(start)
  const goalKey = cellKey(goal)

  const open = new Set<string>([startKey])
  const cameFrom = new Map<string, string>()
  const gScore = new Map<string, number>([[startKey, 0]])
  const fScore = new Map<string, number>([[startKey, heuristic(start, goal)]])

  while (open.size) {
    let currentKey = ""
    let currentF = Number.POSITIVE_INFINITY
    for (const k of open) {
      const f = fScore.get(k) ?? Number.POSITIVE_INFINITY
      if (f < currentF) {
        currentF = f
        currentKey = k
      }
    }
    if (currentKey === goalKey) return reconstruct(cameFrom, currentKey)

    open.delete(currentKey)
    const current = parseCellKey(currentKey)

    for (const [dr, dc, cost] of NEIGHBORS) {
      const nr = current.row + dr
      const nc = current.col + dc
      if (!isWalkableCell(walkable, nr, nc)) continue
      if (dr !== 0 && dc !== 0) {
        if (!isWalkableCell(walkable, current.row + dr, current.col)) continue
        if (!isWalkableCell(walkable, current.row, current.col + dc)) continue
      }
      const neighbor = { row: nr, col: nc }
      const neighborKey = cellKey(neighbor)
      const tentative = (gScore.get(currentKey) ?? Number.POSITIVE_INFINITY) + cost
      if (tentative >= (gScore.get(neighborKey) ?? Number.POSITIVE_INFINITY)) continue
      cameFrom.set(neighborKey, currentKey)
      gScore.set(neighborKey, tentative)
      fScore.set(neighborKey, tentative + heuristic(neighbor, goal))
      open.add(neighborKey)
    }
  }
  return []
}

function heuristic(a: GridCell, b: GridCell): number {
  const dr = Math.abs(a.row - b.row)
  const dc = Math.abs(a.col - b.col)
  return Math.max(dr, dc) + (SQRT2 - 1) * Math.min(dr, dc)
}

function cellKey(c: GridCell): string {
  return `${c.row},${c.col}`
}

function parseCellKey(key: string): GridCell {
  const [row, col] = key.split(",").map(Number)
  return { row, col }
}

function reconstruct(cameFrom: Map<string, string>, currentKey: string): GridCell[] {
  const path: GridCell[] = [parseCellKey(currentKey)]
  let cur = currentKey
  while (cameFrom.has(cur)) {
    cur = cameFrom.get(cur)!
    path.push(parseCellKey(cur))
  }
  path.reverse()
  return path
}

/** Total path length in normalized plate units (for timing at a px/s speed). */
export function pathLengthNorm(points: NormPoint[]): number {
  let len = 0
  for (let i = 1; i < points.length; i++) {
    const dx = points[i]!.x - points[i - 1]!.x
    const dy = points[i]!.y - points[i - 1]!.y
    len += Math.hypot(dx, dy)
  }
  return len
}

export const EXPLORE_WALK_SPEED_PX_PER_S = 180
export const EXPLORE_REDUCED_MOTION_MS = 160