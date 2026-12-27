import { WORLD2D_PLACEHOLDER_TEXTURE, WORLD2D_PLACEHOLDER_TILE } from "@/lib/world2d/render/sprites"

type TextureManagerLike = {
  exists: (key: string) => boolean
  createCanvas?: (key: string, width: number, height: number) => {
    getContext: () => CanvasRenderingContext2D | null
    refresh?: () => void
  } | null
}

function paintChecker(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  a: string,
  b: string,
): void {
  const cell = 8
  for (let y = 0; y < height; y += cell) {
    for (let x = 0; x < width; x += cell) {
      ctx.fillStyle = ((x + y) / cell) % 2 === 0 ? a : b
      ctx.fillRect(x, y, cell, cell)
    }
  }
}

export function ensurePlaceholderTextures(textures: TextureManagerLike): void {
  if (!textures.createCanvas) return
  if (!textures.exists(WORLD2D_PLACEHOLDER_TEXTURE)) {
    const canvas = textures.createCanvas(WORLD2D_PLACEHOLDER_TEXTURE, 64, 96)
    const ctx = canvas?.getContext()
    if (ctx) {
      paintChecker(ctx, 64, 96, "#c45c7a", "#3a2030")
      canvas?.refresh?.()
    }
  }
  if (!textures.exists(WORLD2D_PLACEHOLDER_TILE)) {
    const canvas = textures.createCanvas(WORLD2D_PLACEHOLDER_TILE, 64, 64)
    const ctx = canvas?.getContext()
    if (ctx) {
      paintChecker(ctx, 64, 64, "#8a6a3a", "#3a3020")
      canvas?.refresh?.()
    }
  }
}

export function ensureNamedPlaceholder(
  textures: TextureManagerLike,
  key: string,
  width: number,
  height: number,
  kind: "tile" | "actor" = "tile",
): boolean {
  if (textures.exists(key) || !textures.createCanvas) return textures.exists(key)
  const canvas = textures.createCanvas(key, width, height)
  const ctx = canvas?.getContext()
  if (!ctx) return false
  if (kind === "actor") paintChecker(ctx, width, height, "#c45c7a", "#3a2030")
  else paintChecker(ctx, width, height, "#8a6a3a", "#3a3020")
  canvas?.refresh?.()
  return textures.exists(key)
}

export function ensureTextureOrPlaceholder(
  textures: TextureManagerLike & { exists: (key: string) => boolean },
  key: string,
  warn: (message: string) => void = console.warn,
): string {
  if (textures.exists(key)) return key
  ensurePlaceholderTextures(textures)
  warn(`world2d_missing_texture:${key}`)
  return textures.exists(WORLD2D_PLACEHOLDER_TEXTURE) ? WORLD2D_PLACEHOLDER_TEXTURE : key
}

export function warnMissingTexture(key: string, url?: string): void {
  console.warn("world2d_asset_failed", { key, url: url ?? null })
}
