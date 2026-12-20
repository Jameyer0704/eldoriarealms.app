import lighting from "@/public/world/overlays/overlays-lighting-params-v1.json"
import { LOGICAL_TILE_PX, REGION_COLS } from "@/lib/world2d/constants"

export const OVERLAY_ASSET_BASE = "/world/overlays"
export const OVERLAY_FADE_MS = 800
export const DUSK_OVERLAY_KEY = "world2d-overlay-dusk"
export const NIGHT_OVERLAY_KEY = "world2d-overlay-night"
export const FOG_OVERLAY_KEY = "world2d-overlay-fog"

export const DUSK_OVERLAY_URL = `${OVERLAY_ASSET_BASE}/overlay-dusk-tint-v1.png`
export const NIGHT_OVERLAY_URL = `${OVERLAY_ASSET_BASE}/overlay-night-tint-v1.png`
export const FOG_OVERLAY_URL = `${OVERLAY_ASSET_BASE}/overlay-bridge-fog-v1.png`

export type AmbientTimeOfDay = "dawn" | "morning" | "afternoon" | "dusk" | "night"

export type OverlayWeights = {
  dusk: number
  night: number
  fog: number
}

const TIME_KEYS: readonly AmbientTimeOfDay[] = ["dawn", "morning", "afternoon", "dusk", "night"]

export function normalizeAmbientTime(raw: unknown): AmbientTimeOfDay {
  const value = String(raw ?? "").trim().toLowerCase()
  if ((TIME_KEYS as readonly string[]).includes(value)) return value as AmbientTimeOfDay
  if (value.includes("dusk") || value.includes("evening") || value.includes("sunset")) return "dusk"
  if (value.includes("night") || value.includes("midnight")) return "night"
  if (value.includes("dawn") || value.includes("sunrise")) return "dawn"
  if (value.includes("morning")) return "morning"
  return "afternoon"
}

export function overlayTargets(time: AmbientTimeOfDay): OverlayWeights {
  const fogAlpha = lighting.bridgeFog.alphaByTimeOfDay
  const fog =
    time === "dawn"
      ? fogAlpha.dawn
      : time === "dusk"
        ? fogAlpha.dusk
        : time === "night"
          ? fogAlpha.night
          : fogAlpha.day
  return {
    dusk: time === "dusk" ? lighting.timeOfDay.dusk.vignetteAlpha : 0,
    night: time === "night" ? lighting.timeOfDay.night.vignetteAlpha : 0,
    fog,
  }
}

export function approachWeight(
  current: number,
  target: number,
  dtMs: number,
  reducedMotion: boolean,
  fadeMs = OVERLAY_FADE_MS,
): number {
  if (reducedMotion || fadeMs <= 0) return target
  if (current === target) return target
  const step = Math.max(0, dtMs) / fadeMs
  if (current < target) return Math.min(target, current + step)
  return Math.max(target, current - step)
}

export function stepOverlayWeights(
  current: OverlayWeights,
  target: OverlayWeights,
  dtMs: number,
  reducedMotion: boolean,
): OverlayWeights {
  return {
    dusk: approachWeight(current.dusk, target.dusk, dtMs, reducedMotion),
    night: approachWeight(current.night, target.night, dtMs, reducedMotion),
    fog: approachWeight(current.fog, target.fog, dtMs, reducedMotion),
  }
}

export function fogScrollDeltaPx(dtMs: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0
  return lighting.bridgeFog.scrollSpeedPxPerSec * (Math.max(0, dtMs) / 1000)
}

export function fogBandRect(): { x: number; y: number; width: number; height: number } {
  const [start, end] = lighting.bridgeFog.rivervaleBandTilesY
  const top = Math.min(start ?? 16, end ?? 30)
  const bottom = Math.max(start ?? 16, end ?? 30)
  return {
    x: 0,
    y: top * LOGICAL_TILE_PX,
    width: REGION_COLS * LOGICAL_TILE_PX,
    height: (bottom - top + 1) * LOGICAL_TILE_PX,
  }
}

export function readAmbientTimeOfDay(scene: unknown): AmbientTimeOfDay {
  if (!scene || typeof scene !== "object") return "afternoon"
  const record = scene as {
    timeOfDay?: unknown
    registry?: { get?: (key: string) => unknown }
    data?: { get?: (key: string) => unknown }
    game?: { registry?: { get?: (key: string) => unknown } }
  }
  const candidates = [
    record.timeOfDay,
    record.registry?.get?.("timeOfDay"),
    record.registry?.get?.("time"),
    record.data?.get?.("timeOfDay"),
    record.game?.registry?.get?.("timeOfDay"),
  ]
  for (const candidate of candidates) {
    if (candidate != null && candidate !== "") return normalizeAmbientTime(candidate)
  }
  return "afternoon"
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
  } catch {
    return false
  }
}
