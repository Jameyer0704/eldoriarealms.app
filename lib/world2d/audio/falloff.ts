/** Logical pixels; matches the 32px world grid. */
export const DEFAULT_AMBIENT_RADIUS_TILES = 8

/**
 * Smooth distance falloff in `[0, 1]`.
 * Full volume at the source, silent at and beyond `radius`.
 */
export function distanceFalloff(distance: number, radius: number): number {
  if (!(radius > 0) || !Number.isFinite(distance) || !Number.isFinite(radius)) return 0
  if (distance <= 0) return 1
  if (distance >= radius) return 0
  const t = 1 - distance / radius
  return t * t
}

export function mixAmbientVolume(baseVol: number, falloff: number): number {
  const base = clamp01(baseVol)
  const fade = clamp01(falloff)
  return base * fade
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value <= 0) return 0
  if (value >= 1) return 1
  return value
}

export function radiusTilesToPx(radiusTiles: number, tilePx: number): number {
  const tiles = Number.isFinite(radiusTiles) && radiusTiles > 0 ? radiusTiles : DEFAULT_AMBIENT_RADIUS_TILES
  const px = Number.isFinite(tilePx) && tilePx > 0 ? tilePx : 32
  return tiles * px
}
