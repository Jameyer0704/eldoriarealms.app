import { isWalkableCell } from "@/lib/game/explore/schema"
import type { GridCell } from "@/lib/game/explore/path"

const NEIGHBORS8: Array<[number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [-1, 1],
  [1, -1],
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

function clearStep(grid: string[], from: GridCell, to: GridCell): boolean {
  if (!isWalkableCell(grid, to.row, to.col)) return false
  if (from.row === to.row || from.col === to.col) return true
  return isWalkableCell(grid, from.row, to.col) && isWalkableCell(grid, to.row, from.col)
}

/** One square costs five feet, including diagonals. Never cut a blocked corner. */
function search(
  grid: string[],
  from: GridCell,
  blocked: Set<string>,
  limit: number,
  goal?: GridCell,
) {
  const paths = new Map<string, GridCell[]>([[cellKey(from), [from]]])
  for (const route of paths.values()) {
    const current = route[route.length - 1]
    if (goal && cellKey(current) === cellKey(goal)) break
    if (route.length > limit) continue
    for (const [dr, dc] of NEIGHBORS8) {
      const next = { row: current.row + dr, col: current.col + dc }
      const key = cellKey(next)
      if (paths.has(key) || blocked.has(key) || !clearStep(grid, current, next)) continue
      paths.set(key, [...route, next])
    }
  }
  return paths
}

export function combatPath(
  grid: string[],
  from: GridCell,
  to: GridCell,
  blocked = new Set<string>(),
): GridCell[] {
  return search(grid, from, blocked, Infinity, to).get(cellKey(to)) ?? []
}

export function reachableCombatCells(
  walkable: string[],
  from: GridCell,
  maxCells: number,
  blocked = new Set<string>(),
): Set<string> {
  return new Set(search(walkable, from, blocked, maxCells).keys())
}

export function inAttackRange(grid: string[], from: GridCell, to: GridCell, reach = 1): boolean {
  const distance = chebyshevDistance(from, to)
  if (!distance || distance > reach) return false
  let current = from
  for (let step = 1; step <= distance; step++) {
    const next = {
      row: Math.round(from.row + ((to.row - from.row) * step) / distance),
      col: Math.round(from.col + ((to.col - from.col) * step) / distance),
    }
    if (!clearStep(grid, current, next)) return false
    current = next
  }
  return true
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
