/** Cap canvas backing-store scale so phones stay sharp without 3x fill cost. */
export const WORLD2D_MAX_RENDER_DPR = 1.5

export function world2dRenderDpr(
  _cssWidth: number,
  devicePixelRatio: number | undefined,
  cap = WORLD2D_MAX_RENDER_DPR,
): number {
  const raw = devicePixelRatio && devicePixelRatio > 0 ? devicePixelRatio : 1
  return Math.min(cap, raw)
}

export function world2dBackingStoreSize(
  cssWidth: number,
  cssHeight: number,
  dpr: number,
): { width: number; height: number } {
  const scale = dpr > 0 ? dpr : 1
  return {
    width: Math.max(1, Math.round(cssWidth * scale)),
    height: Math.max(1, Math.round(cssHeight * scale)),
  }
}

/** Camera zoom that keeps logical tiles the same CSS size after DPR backing. */
export function world2dCameraZoomForDpr(baseZoom: number, dpr: number): number {
  const scale = dpr > 0 ? dpr : 1
  return baseZoom * scale
}

export type World2dCanvasScaleTarget = {
  canvas?: {
    width: number
    height: number
    style: { width: string; height: string }
    dataset?: { pixelRatioCap?: string }
  } | null
  renderer?: { resize: (width: number, height: number) => void }
  scale?: {
    gameSize?: { setSize: (width: number, height: number) => void }
    baseSize?: { setSize: (width: number, height: number) => void }
    displaySize?: { setSize: (width: number, height: number) => void }
  }
}

/**
 * Back the Phaser canvas at the capped device pixel ratio and stretch it to the
 * CSS parent. Camera size must match the backing store; zoom multiplies by dpr.
 */
export function applyWorld2dCanvasScale(
  game: World2dCanvasScaleTarget,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
): { width: number; height: number; dpr: number } {
  const backing = world2dBackingStoreSize(cssWidth, cssHeight, dpr)
  const canvas = game.canvas
  if (canvas) {
    canvas.width = backing.width
    canvas.height = backing.height
    canvas.style.width = `${cssWidth}px`
    canvas.style.height = `${cssHeight}px`
    if (canvas.dataset) canvas.dataset.pixelRatioCap = String(dpr)
  }
  game.renderer?.resize(backing.width, backing.height)
  game.scale?.gameSize?.setSize(backing.width, backing.height)
  game.scale?.baseSize?.setSize(backing.width, backing.height)
  game.scale?.displaySize?.setSize(cssWidth, cssHeight)
  return { ...backing, dpr }
}
