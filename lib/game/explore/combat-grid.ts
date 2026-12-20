import {
  EXPLORE_WALK_COLS,
  EXPLORE_WALK_ROWS,
  isWalkableCell,
} from "@/lib/game/explore/walk-grid"
import type { GridCell } from "@/lib/game/explore/path"

const NEIGHBORS8: Array<[number, number]> = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]

function cellKey(c: GridCell): string {
  return `${c.row},${c.col}`
}

export function feetToCombatCells(feet: number): number {
  return Math.max(0, Math.floor(feet / 5))
}

export function manhattanDistance(a: GridCell, b: GridCell): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col)
}

export function chebyshevDistance(a: GridCell, b: GridCell): number {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col))
}

/** Reachable cells within movement budget on walkable tiles (8-dir, no corner cut). */
export function reachableCombatCells(
  walkable: string[],
  from: GridCell,
  maxCells: number,
  blocked: Set<string> = new Set(),
): Set<string> {
  const dist = new Map<string, number>()
  const q: GridCell[] = [from]
  dist.set(cellKey(from), 0)

  for (let qi = 0; qi < q.length; qi++) {
    const cur = q[qi]!
    const d = dist.get(cellKey(cur)) ?? 0
    if (d >= maxCells) continue

    for (const [dr, dc] of NEIGHBORS8) {
      const nr = cur.row + dr
      const nc = cur.col + dc
      if (nr < 0 || nr >= EXPLORE_WALK_ROWS || nc < 0 || nc >= EXPLORE_WALK_COLS) continue
      if (!isWalkableCell(walkable, nr, nc)) continue
      const nk = cellKey({ row: nr, col: nc })
      if (blocked.has(nk)) continue
      if (dr !== 0 && dc !== 0) {
        if (!isWalkableCell(walkable, cur.row + dr, cur.col) || !isWalkableCell(walkable, cur.row, cur.col + dc)) {
          continue
        }
      }
      const nd = d + 1
      if (nd > maxCells) continue
      const prev = dist.get(nk)
      if (prev !== undefined && prev <= nd) continue
      dist.set(nk, nd)
      q.push({ row: nr, col: nc })
    }
  }

  return new Set([...dist.keys()])
}

export function parseCellId(id: string): GridCell | null {
  const m = /^(\d+),(\d+)$/.exec(id.trim())
  if (!m) return null
  const row = Number.parseInt(m[1]!, 10)
  const col = Number.parseInt(m[2]!, 10)
  if (!Number.isFinite(row) || !Number.isFinite(col)) return null
  return { row, col }
}

export function isWithinMovement(
  walkable: string[],
  from: GridCell,
  to: GridCell,
  maxCells: number,
  blocked: Set<string> = new Set(),
): boolean {
  const reach = reachableCombatCells(walkable, from, maxCells, blocked)
  return reach.has(cellKey(to))
}