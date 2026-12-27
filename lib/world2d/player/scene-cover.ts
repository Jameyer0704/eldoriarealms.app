/** Matches the Phaser world background so a remount does not flash the page. */
export const WORLD2D_SCENE_COVER_COLOR = "#1a1f28"

type CoverImageData = { data: ArrayLike<number> }

type CoverContext = {
  drawImage: (source: never, dx: number, dy: number) => void
  fillRect: (x: number, y: number, width: number, height: number) => void
  getImageData: (sx: number, sy: number, sw: number, sh: number) => CoverImageData
  fillStyle: string | CanvasGradient | CanvasPattern
}

type CoverCanvas = {
  width: number
  height: number
  getContext: (contextId: "2d") => CoverContext | null
}

type CoverSource = {
  width: number
  height: number
}

function frameLooksBlank(ctx: CoverContext, width: number, height: number): boolean {
  const points = [
    [0, 0],
    [Math.max(0, Math.floor(width / 2)), Math.max(0, Math.floor(height / 2))],
    [Math.max(0, width - 1), Math.max(0, height - 1)],
  ] as const
  return points.every(([x, y]) => {
    const pixel = ctx.getImageData(x, y, 1, 1).data
    return (pixel[3] ?? 0) === 0
  })
}

/**
 * Copy the outgoing canvas onto the cover. WebGL reads can come back empty
 * without a preserved drawing buffer, so fall back to the scene background.
 */
export function paintWorld2dSceneCover(
  cover: CoverCanvas,
  source: CoverSource | null,
): "frame" | "color" {
  const ctx = cover.getContext("2d")
  if (!ctx) return "color"

  if (source && source.width > 0 && source.height > 0) {
    cover.width = source.width
    cover.height = source.height
    try {
      ;(ctx.drawImage as (frame: CoverSource, dx: number, dy: number) => void)(source, 0, 0)
      if (!frameLooksBlank(ctx, cover.width, cover.height)) return "frame"
    } catch {
      // Canvas readback can throw if the frame is unavailable.
    }
  }

  ctx.fillStyle = WORLD2D_SCENE_COVER_COLOR
  ctx.fillRect(0, 0, Math.max(cover.width, 1), Math.max(cover.height, 1))
  return "color"
}

const SCENE_CLEAR_RGB = [26, 31, 40] as const

/** True when a canvas readback is still the Phaser clear color, not a painted scene. */
export function canvasShowsWorld2dScene(source: CoverSource | null): boolean {
  if (!source || source.width < 2 || source.height < 2) return false
  if (typeof document === "undefined") return false
  const canvas = document.createElement("canvas")
  canvas.width = source.width
  canvas.height = source.height
  const ctx = canvas.getContext("2d")
  if (!ctx) return false
  try {
    ctx.drawImage(source as CanvasImageSource, 0, 0)
  } catch {
    return false
  }
  const points = [
    [2, 2],
    [Math.floor(canvas.width / 2), Math.floor(canvas.height / 2)],
    [canvas.width - 3, canvas.height - 3],
  ] as const
  return points.some(([x, y]) => {
    const pixel = ctx.getImageData(x, y, 1, 1).data
    return (
      Math.abs((pixel[0] ?? 0) - SCENE_CLEAR_RGB[0]) > 6 ||
      Math.abs((pixel[1] ?? 0) - SCENE_CLEAR_RGB[1]) > 6 ||
      Math.abs((pixel[2] ?? 0) - SCENE_CLEAR_RGB[2]) > 6
    )
  })
}
