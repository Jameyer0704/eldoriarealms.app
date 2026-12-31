import type { Vec3 } from "@/lib/world3d/types"
import type { CombatGridDef, GridCell } from "@/lib/world3d/combat3d/types"

export const COMBAT_MOVE_CELLS = 6
export const MELEE_REACH_CELLS = 1
export const DEFAULT_SPELL_RANGE_CELLS = 12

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

export const COURTYARD_GRID: CombatGridDef = {
  cols: 14,
  rows: 12,
  cellSize: 1.35,
  blocked: ["2,3", "2,10", "5,6", "5,7", "9,2", "9,11"],
}

export function cellKey(cell: GridCell): string {
  return `${cell.row},${cell.col}`
}

export function parseCellKey(key: string): GridCell | null {
  const match = /^(-?\d+),(-?\d+)$/.exec(key.trim())
  if (!match) return null
  return { row: Number(match[1]), col: Number(match[2]) }
}

export function cellsEqual(a: GridCell, b: GridCell): boolean {
  return a.row === b.row && a.col === b.col
}

export function inBounds(grid: CombatGridDef, cell: GridCell): boolean {
  return cell.row >= 0 && cell.col >= 0 && cell.row < grid.rows && cell.col < grid.cols
}

export function isBlocked(grid: CombatGridDef, cell: GridCell): boolean {
  return grid.blocked.includes(cellKey(cell))
}

export function isWalkable(grid: CombatGridDef, cell: GridCell, occupied: Set<string> = new Set()): boolean {
  return inBounds(grid, cell) && !isBlocked(grid, cell) && !occupied.has(cellKey(cell))
}

export function chebyshev(a: GridCell, b: GridCell): number {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col))
}

export function cellToWorld(grid: CombatGridDef, cell: GridCell, y = 0): Vec3 {
  const x = (cell.col - (grid.cols - 1) / 2) * grid.cellSize
  const z = (cell.row - (grid.rows - 1) / 2) * grid.cellSize
  return [x, y, z]
}

export function worldToCell(grid: CombatGridDef, x: number, z: number): GridCell | null {
  const col = Math.round(x / grid.cellSize + (grid.cols - 1) / 2)
  const row = Math.round(z / grid.cellSize + (grid.rows - 1) / 2)
  const cell = { row, col }
  return inBounds(grid, cell) ? cell : null
}

export function facingToward(from: GridCell, to: GridCell): number {
  const dx = to.col - from.col
  const dz = to.row - from.row
  if (dx === 0 && dz === 0) return 0
  return Math.atan2(dx, dz)
}

function clearStep(grid: CombatGridDef, from: GridCell, to: GridCell, occupied: Set<string>): boolean {
  if (!isWalkable(grid, to, occupied)) return false
  if (from.row === to.row || from.col === to.col) return true
  const sideA = { row: from.row, col: to.col }
  const sideB = { row: to.row, col: from.col }
  return isWalkable(grid, sideA, occupied) && isWalkable(grid, sideB, occupied)
}

function search(
  grid: CombatGridDef,
  from: GridCell,
  occupied: Set<string>,
  limit: number,
  goal?: GridCell,
): Map<string, GridCell[]> {
  const startOccupied = new Set(occupied)
  startOccupied.delete(cellKey(from))
  const paths = new Map<string, GridCell[]>([[cellKey(from), [from]]])
  const queue: GridCell[] = [from]
  while (queue.length) {
    const current = queue.shift()!
    const route = paths.get(cellKey(current))!
    if (goal && cellsEqual(current, goal)) break
    if (route.length - 1 >= limit) continue
    for (const [dr, dc] of NEIGHBORS8) {
      const next = { row: current.row + dr, col: current.col + dc }
      const key = cellKey(next)
      if (paths.has(key) || !clearStep(grid, current, next, startOccupied)) continue
      paths.set(key, [...route, next])
      queue.push(next)
    }
  }
  return paths
}

export function combatPath(
  grid: CombatGridDef,
  from: GridCell,
  to: GridCell,
  occupied: Set<string> = new Set(),
  limit = Infinity,
): GridCell[] {
  if (cellsEqual(from, to)) return [from]
  return search(grid, from, occupied, limit, to).get(cellKey(to)) ?? []
}

export function reachableCells(
  grid: CombatGridDef,
  from: GridCell,
  maxCells: number,
  occupied: Set<string> = new Set(),
): Set<string> {
  return new Set(search(grid, from, occupied, maxCells).keys())
}

export function cellsInRange(grid: CombatGridDef, from: GridCell, range: number): string[] {
  const keys: string[] = []
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const cell = { row, col }
      if (chebyshev(from, cell) <= range && chebyshev(from, cell) > 0) keys.push(cellKey(cell))
    }
  }
  return keys
}

export function cellsInRadius(grid: CombatGridDef, center: GridCell, radius: number): string[] {
  const keys: string[] = []
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const cell = { row, col }
      if (inBounds(grid, cell) && chebyshev(center, cell) <= radius) keys.push(cellKey(cell))
    }
  }
  return keys
}

export function occupiedKeys(
  cells: Record<string, GridCell>,
  ignoreId?: string,
  livingIds?: Set<string>,
): Set<string> {
  const occupied = new Set<string>()
  for (const [id, cell] of Object.entries(cells)) {
    if (id === ignoreId) continue
    if (livingIds && !livingIds.has(id)) continue
    occupied.add(cellKey(cell))
  }
  return occupied
}

/** Step toward a goal, stopping when adjacent. Used by telegraphed enemy AI movement. */
export function approachPath(
  grid: CombatGridDef,
  from: GridCell,
  goal: GridCell,
  occupied: Set<string>,
  maxCells: number,
  stopAtRange = MELEE_REACH_CELLS,
): GridCell[] {
  if (chebyshev(from, goal) <= stopAtRange) return [from]
  const candidates: GridCell[] = []
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const cell = { row, col }
      if (chebyshev(cell, goal) <= stopAtRange && isWalkable(grid, cell, occupied)) {
        candidates.push(cell)
      }
    }
  }
  candidates.sort((a, b) => chebyshev(from, a) - chebyshev(from, b) || chebyshev(a, goal) - chebyshev(b, goal))
  for (const dest of candidates) {
    const path = combatPath(grid, from, dest, occupied, maxCells)
    if (path.length > 1 && path.length - 1 <= maxCells) return path
  }
  const fallback = combatPath(grid, from, goal, occupied, maxCells)
  if (fallback.length > 1) return fallback.slice(0, maxCells + 1)
  return [from]
}
