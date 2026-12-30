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

/* ------------------------------------------------------------------------ */
/* Runtime tileset extrusion (seam fix for render scales below 1.0).         */
/* ------------------------------------------------------------------------ */

export const WORLD2D_EXTRUDED_FLAG = "__world2dExtruded"

type ExtrudeSourceLike = {
  width?: number
  height?: number
  image?: unknown
  source?: unknown
  isCanvas?: boolean
  glTexture?: unknown
  scaleMode?: number
  renderer?: {
    gl?: unknown
    createCanvasTexture?: (canvas: unknown, mipmap: boolean, flipY: boolean) => unknown
    deleteTexture?: (glTexture: unknown) => unknown
    setTextureFilter?: (glTexture: unknown, mode: number) => unknown
  } | null
  flipY?: boolean
}

type ExtrudeTextureLike = {
  source?: ExtrudeSourceLike[]
  getSourceImage?: () => unknown
  has?: (name: string) => boolean
  add?: (name: string, sourceIndex: number, x: number, y: number, w: number, h: number) => unknown
  getFrameNames?: () => string[]
  remove?: (name: string) => unknown
  [WORLD2D_EXTRUDED_FLAG]?: boolean
}

export type ExtrudeTextureManagerLike = {
  exists: (key: string) => boolean
  get: (key: string) => ExtrudeTextureLike
}

export type ExtrudeTilesetLike = {
  name?: string
  image?: unknown
  tileWidth?: number
  tileHeight?: number
  tileMargin?: number
  tileSpacing?: number
  columns?: number
}

function isDrawable(value: unknown): value is CanvasImageSource & { width: number; height: number } {
  if (!value || typeof value !== "object") return false
  const v = value as { width?: unknown; height?: unknown }
  return typeof v.width === "number" && typeof v.height === "number" && v.width > 0 && v.height > 0
}

/**
 * Build an extruded copy of a packed tileset image: every tile gets a 1px
 * border copied from its own edge pixels (corners from the corner pixel), so
 * linear sampling at fractional scales reads the tile's own edge instead of
 * the neighbouring tile in the sheet.
 */
export function buildExtrudedTilesetCanvas(
  source: CanvasImageSource & { width: number; height: number },
  tileWidth: number,
  tileHeight: number,
  extrude = TILE_EXTRUDE_PX,
): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null
  const columns = Math.floor(source.width / tileWidth)
  const rows = Math.floor(source.height / tileHeight)
  if (columns < 1 || rows < 1) return null
  if (columns * tileWidth !== source.width || rows * tileHeight !== source.height) return null
  const layout = extrudedTilesetLayout(tileWidth, tileHeight, columns, rows, extrude)
  const canvas = document.createElement("canvas")
  canvas.width = layout.imageWidth
  canvas.height = layout.imageHeight
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.imageSmoothingEnabled = false
  const e = extrude
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const sx = col * tileWidth
      const sy = row * tileHeight
      const { x: dx, y: dy } = extrudedTileOrigin(row * columns + col, layout)
      ctx.drawImage(source, sx, sy, tileWidth, tileHeight, dx, dy, tileWidth, tileHeight)
      // edges
      ctx.drawImage(source, sx, sy, 1, tileHeight, dx - e, dy, e, tileHeight)
      ctx.drawImage(source, sx + tileWidth - 1, sy, 1, tileHeight, dx + tileWidth, dy, e, tileHeight)
      ctx.drawImage(source, sx, sy, tileWidth, 1, dx, dy - e, tileWidth, e)
      ctx.drawImage(source, sx, sy + tileHeight - 1, tileWidth, 1, dx, dy + tileHeight, tileWidth, e)
      // corners
      ctx.drawImage(source, sx, sy, 1, 1, dx - e, dy - e, e, e)
      ctx.drawImage(source, sx + tileWidth - 1, sy, 1, 1, dx + tileWidth, dy - e, e, e)
      ctx.drawImage(source, sx, sy + tileHeight - 1, 1, 1, dx - e, dy + tileHeight, e, e)
      ctx.drawImage(source, sx + tileWidth - 1, sy + tileHeight - 1, 1, 1, dx + tileWidth, dy + tileHeight, e, e)
    }
  }
  return canvas
}

function currentGameTextureManager(): ExtrudeTextureManagerLike | null {
  if (typeof window === "undefined") return null
  const probe = (window as unknown as { __ELDORIA_WORLD2D__?: { getGame?: () => { textures?: ExtrudeTextureManagerLike } | null } })
    .__ELDORIA_WORLD2D__
  const game = probe?.getGame?.()
  return game?.textures ?? null
}

/**
 * Extrude the tileset texture in place (once per texture) and report the
 * margin/spacing the tilemap must slice it with. Returns null when the
 * texture cannot be extruded, so callers keep the authored slice.
 */
export function ensureExtrudedTilesetTexture(
  tileset: ExtrudeTilesetLike,
  textures: ExtrudeTextureManagerLike | null = currentGameTextureManager(),
): { tileMargin: number; tileSpacing: number } | null {
  const key = tileset.name
  if (!key || !textures || typeof textures.exists !== "function" || !textures.exists(key)) return null
  // Only packed sheets (no authored margin/spacing) are extruded.
  if ((tileset.tileMargin ?? 0) !== 0 || (tileset.tileSpacing ?? 0) !== 0) return null
  const tileWidth = tileset.tileWidth && tileset.tileWidth > 0 ? tileset.tileWidth : 64
  const tileHeight = tileset.tileHeight && tileset.tileHeight > 0 ? tileset.tileHeight : 64
  const texture = textures.get(key)
  const extrudedSlice = { tileMargin: TILE_EXTRUDE_PX, tileSpacing: TILE_EXTRUDE_PX * 2 }
  if (texture[WORLD2D_EXTRUDED_FLAG]) return extrudedSlice
  const source = texture.getSourceImage?.()
  if (!isDrawable(source)) return null
  const canvas = buildExtrudedTilesetCanvas(source, tileWidth, tileHeight)
  if (!canvas) return null
  const src = texture.source?.[0]
  if (!src) return null
  const renderer = src.renderer
  const previousFilter = src.scaleMode
  if (src.glTexture && renderer?.deleteTexture) {
    try {
      renderer.deleteTexture(src.glTexture)
    } catch {
      /* already gone */
    }
  }
  src.glTexture = null
  src.source = canvas
  src.image = canvas
  src.isCanvas = true
  src.width = canvas.width
  src.height = canvas.height
  if (renderer?.gl && renderer.createCanvasTexture) {
    src.glTexture = renderer.createCanvasTexture(canvas, false, Boolean(src.flipY))
    if (previousFilter !== undefined && renderer.setTextureFilter) renderer.setTextureFilter(src.glTexture, previousFilter)
  }
  // Frames cut from the unpadded sheet (y-sorted footprints use `tile-N`) move to the extruded grid.
  const columns = Math.max(1, Math.floor(source.width / tileWidth))
  const layout = extrudedTilesetLayout(tileWidth, tileHeight, columns, Math.max(1, Math.floor(source.height / tileHeight)))
  for (const name of texture.getFrameNames?.() ?? []) {
    const match = /^tile-(\d+)$/.exec(name)
    if (!match || !texture.remove || !texture.add) continue
    const frame = Number(match[1])
    const origin = extrudedTileOrigin(frame, layout)
    texture.remove(name)
    texture.add(name, 0, origin.x, origin.y, tileWidth, tileHeight)
  }
  const base = (texture as unknown as { frames?: Record<string, { cutX?: number; cutY?: number; width?: number; height?: number; realWidth?: number; realHeight?: number; updateUVs?: () => void }> }).frames?.["__BASE"]
  if (base) {
    base.cutX = 0
    base.cutY = 0
    base.width = canvas.width
    base.height = canvas.height
    base.updateUVs?.()
  }
  texture[WORLD2D_EXTRUDED_FLAG] = true
  return extrudedSlice
}
