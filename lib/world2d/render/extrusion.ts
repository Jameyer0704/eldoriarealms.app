export const TILE_EXTRUDE_PX = 1

export type ExtrudedTilesetLayout = {
  tileWidth: number
  tileHeight: number
  columns: number
  rows: number
  margin: number
  spacing: number
  imageWidth: number
  imageHeight: number
}

export function extrudedTilesetLayout(
  tileWidth: number,
  tileHeight: number,
  columns: number,
  rows: number,
  extrude = TILE_EXTRUDE_PX,
): ExtrudedTilesetLayout {
  const spacing = extrude * 2
  const margin = extrude
  return {
    tileWidth,
    tileHeight,
    columns,
    rows,
    margin,
    spacing,
    imageWidth: margin * 2 + columns * tileWidth + Math.max(0, columns - 1) * spacing,
    imageHeight: margin * 2 + rows * tileHeight + Math.max(0, rows - 1) * spacing,
  }
}

export function extrudedTileOrigin(
  frame: number,
  layout: ExtrudedTilesetLayout,
): { x: number; y: number } {
  const col = frame % layout.columns
  const row = Math.floor(frame / layout.columns)
  return {
    x: layout.margin + col * (layout.tileWidth + layout.spacing),
    y: layout.margin + row * (layout.tileHeight + layout.spacing),
  }
}
