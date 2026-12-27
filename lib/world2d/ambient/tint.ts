import type { AmbientTimeOfDay } from "@/lib/world2d/ambient/overlays"
import type { WorldTint } from "@/lib/world2d/regions/types"

export type ApplyWorldTint = (tint: WorldTint) => void

const TINT_BY_TIME: Record<AmbientTimeOfDay, { color: number; alpha: number }> = {
  dawn: { color: 0xffc8a0, alpha: 0.18 },
  morning: { color: 0xffffff, alpha: 0 },
  afternoon: { color: 0xfff4d8, alpha: 0.04 },
  dusk: { color: 0xc4784a, alpha: 0.28 },
  night: { color: 0x1a2744, alpha: 0.45 },
}

export function worldTintFor(timeOfDay: AmbientTimeOfDay, hour: number): WorldTint {
  const base = TINT_BY_TIME[timeOfDay]
  return { ...base, timeOfDay, hour }
}

function asTintFn(value: unknown): ApplyWorldTint | null {
  return typeof value === "function" ? (value as ApplyWorldTint) : null
}

/** ENG-A tint hook. Returns the hook when the host or registry exposes one. */
export function findWorldTintHook(scene: unknown): ApplyWorldTint | null {
  if (!scene || typeof scene !== "object") return null
  const record = scene as {
    applyWorldTint?: unknown
    world2d?: { applyWorldTint?: unknown }
    registry?: { get?: (key: string) => unknown }
    game?: { registry?: { get?: (key: string) => unknown } }
  }
  return (
    asTintFn(record.applyWorldTint) ??
    asTintFn(record.world2d?.applyWorldTint) ??
    asTintFn(record.registry?.get?.("applyWorldTint")) ??
    asTintFn(record.game?.registry?.get?.("applyWorldTint"))
  )
}

type FallbackScene = {
  cameras?: { main?: { setTint?: (color: number) => unknown } }
  children?: { list?: Array<{ setTint?: (color: number) => unknown }> }
}

export function applyWorldTintOrFallback(scene: unknown, tint: WorldTint): "hook" | "fallback" | "none" {
  const hook = findWorldTintHook(scene)
  if (hook) {
    hook(tint)
    return "hook"
  }
  if (!scene || typeof scene !== "object") return "none"
  const fallback = scene as FallbackScene
  if (tint.alpha <= 0) {
    fallback.cameras?.main?.setTint?.(0xffffff)
    return fallback.cameras?.main?.setTint ? "fallback" : "none"
  }
  if (fallback.cameras?.main?.setTint) {
    fallback.cameras.main.setTint(tint.color)
    return "fallback"
  }
  return "none"
}

export function publishTimeOfDay(scene: unknown, timeOfDay: AmbientTimeOfDay, hour: number): void {
  if (!scene || typeof scene !== "object") return
  const record = scene as {
    timeOfDay?: string
    registry?: { set?: (key: string, value: unknown) => unknown }
    data?: { set?: (key: string, value: unknown) => unknown }
    game?: { registry?: { set?: (key: string, value: unknown) => unknown } }
  }
  record.timeOfDay = timeOfDay
  record.registry?.set?.("timeOfDay", timeOfDay)
  record.registry?.set?.("worldHour", hour)
  record.data?.set?.("timeOfDay", timeOfDay)
  record.game?.registry?.set?.("timeOfDay", timeOfDay)
}
