export const EXPLORE_WALK_ROWS = 18
export const EXPLORE_WALK_COLS = 32

export function normToWalkCell(x: number, y: number): { row: number; col: number } {
  const col = Math.min(EXPLORE_WALK_COLS - 1, Math.max(0, Math.floor(x * EXPLORE_WALK_COLS)))
  const row = Math.min(EXPLORE_WALK_ROWS - 1, Math.max(0, Math.floor(y * EXPLORE_WALK_ROWS)))
  return { row, col }
}

export function isWalkableCell(walkable: string[], row: number, col: number): boolean {
  if (row < 0 || row >= EXPLORE_WALK_ROWS || col < 0 || col >= EXPLORE_WALK_COLS) return false
  return walkable[row]?.[col] === "."
}
