import { ART_SPRITE_SCALE, WALK_FRAME_HEIGHT, WALK_FRAME_WIDTH } from "@/lib/world2d/constants"

export const WORLD2D_PLACEHOLDER_TEXTURE = "world2d-placeholder"
export const WORLD2D_PLACEHOLDER_TILE = "world2d-placeholder-tile"

export type TextureSize = { width: number; height: number }

export function spritesheetFrameCount(
  sheetWidth: number,
  sheetHeight: number,
  frameWidth = WALK_FRAME_WIDTH,
  frameHeight = WALK_FRAME_HEIGHT,
): number {
  if (frameWidth <= 0 || frameHeight <= 0) return 0
  const cols = Math.floor(sheetWidth / frameWidth)
  const rows = Math.floor(sheetHeight / frameHeight)
  return Math.max(0, cols * rows)
}

/** True when a multi-frame sheet was registered as a single full-image frame. */
export function textureLooksUnsliced(
  size: TextureSize,
  frameWidth = WALK_FRAME_WIDTH,
  frameHeight = WALK_FRAME_HEIGHT,
): boolean {
  return spritesheetFrameCount(size.width, size.height, frameWidth, frameHeight) > 1
}

export function characterDisplaySize(
  frameWidth = WALK_FRAME_WIDTH,
  frameHeight = WALK_FRAME_HEIGHT,
  scale = ART_SPRITE_SCALE,
): { width: number; height: number } {
  return { width: frameWidth * scale, height: frameHeight * scale }
}

export function spritesheetFrameRect(
  frameIndex: number,
  sheetWidth: number,
  frameWidth = WALK_FRAME_WIDTH,
  frameHeight = WALK_FRAME_HEIGHT,
): { x: number; y: number; width: number; height: number } | null {
  const cols = Math.floor(sheetWidth / frameWidth)
  if (cols <= 0 || frameIndex < 0) return null
  const col = frameIndex % cols
  const row = Math.floor(frameIndex / cols)
  return {
    x: col * frameWidth,
    y: row * frameHeight,
    width: frameWidth,
    height: frameHeight,
  }
}

type FrameTextureLike = {
  frameTotal?: number
  getSourceImage?: () => { width?: number; height?: number } | HTMLImageElement | HTMLCanvasElement
  has?: (name: string) => boolean
  add?: (
    name: string | number,
    sourceIndex: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ) => unknown
  setFilter?: (filter: number) => unknown
}

type TextureManagerLike = {
  exists: (key: string) => boolean
  get: (key: string) => FrameTextureLike
}

/**
 * If a walk/idle sheet landed as one full-image frame, slice 64×96 frames so
 * actors draw as a single character instead of the whole sheet.
 */
export function ensureSpritesheetFrames(
  textures: TextureManagerLike,
  key: string,
  frameWidth = WALK_FRAME_WIDTH,
  frameHeight = WALK_FRAME_HEIGHT,
): { sliced: boolean; frames: number; warning?: string } {
  if (!textures.exists(key)) {
    return { sliced: false, frames: 0, warning: `world2d_texture_missing:${key}` }
  }
  const texture = textures.get(key)
  const source = texture.getSourceImage?.()
  const width = source && "width" in source ? Number(source.width) || 0 : 0
  const height = source && "height" in source ? Number(source.height) || 0 : 0
  const expected = spritesheetFrameCount(width, height, frameWidth, frameHeight)
  const frameTotal = texture.frameTotal ?? 1
  if (expected <= 1) {
    return { sliced: false, frames: Math.max(1, frameTotal) }
  }
  if (frameTotal > 1 && texture.has?.("0")) {
    return { sliced: false, frames: frameTotal }
  }
  if (!texture.add) {
    return {
      sliced: false,
      frames: frameTotal,
      warning: `world2d_spritesheet_unsliced:${key}:${width}x${height}`,
    }
  }
  for (let frame = 0; frame < expected; frame++) {
    const rect = spritesheetFrameRect(frame, width, frameWidth, frameHeight)
    if (!rect) continue
    if (texture.has?.(String(frame))) continue
    texture.add(frame, 0, rect.x, rect.y, rect.width, rect.height)
  }
  return {
    sliced: true,
    frames: expected,
    warning: `world2d_spritesheet_resliced:${key}:${width}x${height}`,
  }
}
