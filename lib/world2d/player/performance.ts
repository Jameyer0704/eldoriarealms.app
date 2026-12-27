export const MAX_PIXEL_RATIO = 1.5
export const TARGET_FPS = 60
export const MIN_ACCEPTABLE_FPS = 55

export function capPixelRatio(devicePixelRatio: number | undefined, cap = MAX_PIXEL_RATIO): number {
  const raw = devicePixelRatio && devicePixelRatio > 0 ? devicePixelRatio : 1
  return Math.min(cap, raw)
}

/** Phone views keep the 1.5 cap. Wide 1440 layouts drop to 1x to hold frame time. */
export function pixelRatioForViewport(cssWidth: number, devicePixelRatio: number | undefined): number {
  const cap = cssWidth >= 1200 ? 1 : MAX_PIXEL_RATIO
  return capPixelRatio(devicePixelRatio, cap)
}

/** Wide canvases render at half backing resolution, then stretch to the parent CSS size. */
export function renderScaleForViewport(cssWidth: number, devicePixelRatio: number | undefined): number {
  if (cssWidth >= 1200) return 0.55
  return pixelRatioForViewport(cssWidth, devicePixelRatio)
}

export function isFpsDebugEnabled(search: string | URLSearchParams | null | undefined): boolean {
  if (!search) return false
  const params = typeof search === "string" ? new URLSearchParams(search.startsWith("?") ? search.slice(1) : search) : search
  return params.get("debug") === "fps"
}

export function shouldPauseForHiddenTab(hidden: boolean): boolean {
  return hidden
}

type Poolable = {
  setActive: (value: boolean) => unknown
  setVisible: (value: boolean) => unknown
}

export class ObjectPool<T extends Poolable> {
  private readonly free: T[] = []
  private readonly factory: () => T

  constructor(factory: () => T, preload = 0) {
    this.factory = factory
    for (let i = 0; i < preload; i++) {
      const item = factory()
      item.setActive(false)
      item.setVisible(false)
      this.free.push(item)
    }
  }

  acquire(): T {
    const item = this.free.pop() ?? this.factory()
    item.setActive(true)
    item.setVisible(true)
    return item
  }

  release(item: T): void {
    item.setActive(false)
    item.setVisible(false)
    this.free.push(item)
  }

  get idleCount(): number {
    return this.free.length
  }
}
