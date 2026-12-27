import type { RegionFadeAdapter } from "@/lib/world2d/regions/fade"

type FadeCamera = {
  fadeOut?: (duration: number, r?: number, g?: number, b?: number) => unknown
  fadeIn?: (duration: number, r?: number, g?: number, b?: number) => unknown
  once?: (event: string, fn: () => void) => unknown
}

function wait(camera: FadeCamera | undefined, durationMs: number, start: "out" | "in"): Promise<void> {
  if (!camera) return Promise.resolve()
  const run = start === "out" ? camera.fadeOut : camera.fadeIn
  if (!run) return Promise.resolve()
  return new Promise((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      resolve()
    }
    camera.once?.(start === "out" ? "camerafadeoutcomplete" : "camerafadeincomplete", done)
    run.call(camera, durationMs, 8, 10, 14)
    setTimeout(done, durationMs + 40)
  })
}

/** Thin Phaser camera adapter. Swap this file if the engine changes. */
export function createPhaserFadeAdapter(scene: unknown): RegionFadeAdapter {
  const camera =
    scene && typeof scene === "object"
      ? ((scene as { cameras?: { main?: FadeCamera } }).cameras?.main ?? undefined)
      : undefined
  return {
    fadeOut: (durationMs) => wait(camera, durationMs, "out"),
    fadeIn: (durationMs) => wait(camera, durationMs, "in"),
  }
}
