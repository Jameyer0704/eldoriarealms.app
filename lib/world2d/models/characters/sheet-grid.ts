/** Explicit sprite-sheet frame grid. Every consumer must read cols/rows/frame size from here. */
export type SpriteSheetGrid = {
  src: string
  cols: number
  rows: number
  frameW: number
  frameH: number
}

export type SheetCell = {
  col: number
  row: number
}

export function sheetPixelSize(grid: SpriteSheetGrid): { width: number; height: number } {
  return { width: grid.cols * grid.frameW, height: grid.rows * grid.frameH }
}

export function assertGridFitsImage(
  grid: SpriteSheetGrid,
  image: { width: number; height: number },
): void {
  const expected = sheetPixelSize(grid)
  if (image.width !== expected.width || image.height !== expected.height) {
    throw new Error(
      `sheet_grid_mismatch:${grid.src} image ${image.width}x${image.height} grid ${expected.width}x${expected.height}`,
    )
  }
}

export function clampCell(grid: SpriteSheetGrid, cell: SheetCell): SheetCell {
  return {
    col: Math.max(0, Math.min(grid.cols - 1, cell.col)),
    row: Math.max(0, Math.min(grid.rows - 1, cell.row)),
  }
}

function offsetPx(value: number): string {
  const px = value === 0 ? 0 : -value
  return `${px}px`
}

/** CSS background metrics that keep one frame visible at the requested display height. */
export function sheetBackgroundMetrics(
  grid: SpriteSheetGrid,
  cell: SheetCell,
  displayHeightPx: number,
): {
  width: number
  height: number
  backgroundSize: string
  backgroundPosition: string
} {
  const safe = clampCell(grid, cell)
  const scale = displayHeightPx / grid.frameH
  const width = grid.frameW * scale
  return {
    width,
    height: displayHeightPx,
    backgroundSize: `${grid.frameW * grid.cols * scale}px ${grid.frameH * grid.rows * scale}px`,
    backgroundPosition: `${offsetPx(safe.col * grid.frameW * scale)} ${offsetPx(safe.row * grid.frameH * scale)}`,
  }
}
