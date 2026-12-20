import type { CollisionGrid } from "@/lib/world2d/types"
import { isWalkableTile } from "@/lib/world2d/collision-grid"

type Node = { col: number; row: number; g: number; f: number; parent?: Node }

function heuristic(a: { col: number; row: number }, b: { col: number; row: number }): number {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row)
}

/** 4-connected A* on walkable tiles. Returns tile path inclusive of start; empty if unreachable. */
export function findPath(
  grid: CollisionGrid,
  start: { col: number; row: number },
  goal: { col: number; row: number },
): Array<{ col: number; row: number }> {
  if (!isWalkableTile(grid, goal.col, goal.row)) return []
  if (start.col === goal.col && start.row === goal.row) return [start]

  const open: Node[] = [{ ...start, g: 0, f: heuristic(start, goal) }]
  const key = (c: number, r: number) => `${c},${r}`
  const best = new Map<string, number>()

  const dirs = [
    { col: 0, row: -1 },
    { col: 0, row: 1 },
    { col: -1, row: 0 },
    { col: 1, row: 0 },
  ]

  while (open.length) {
    open.sort((a, b) => a.f - b.f)
    const current = open.shift()!
    if (current.col === goal.col && current.row === goal.row) {
      const path: Array<{ col: number; row: number }> = []
      let node: Node | undefined = current
      while (node) {
        path.push({ col: node.col, row: node.row })
        node = node.parent
      }
      return path.reverse()
    }

    const ck = key(current.col, current.row)
    if (best.has(ck) && best.get(ck)! < current.g) continue
    best.set(ck, current.g)

    for (const d of dirs) {
      const ncol = current.col + d.col
      const nrow = current.row + d.row
      if (!isWalkableTile(grid, ncol, nrow)) continue
      const g = current.g + 1
      const nk = key(ncol, nrow)
      if (best.has(nk) && best.get(nk)! <= g) continue
      const next: Node = { col: ncol, row: nrow, g, f: g + heuristic({ col: ncol, row: nrow }, goal), parent: current }
      open.push(next)
    }
  }

  return []
}