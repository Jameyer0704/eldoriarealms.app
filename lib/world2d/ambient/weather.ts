import type { AmbientTimeOfDay } from "@/lib/world2d/ambient/overlays"
import { worldRegionVisual } from "@/lib/world2d/regions/visuals"

export type WorldWeatherKind = "clear" | "rain" | "fog"

export type WorldWeatherState = {
  kind: WorldWeatherKind
  regionId: string
  hour: number
  fogAlpha: number
  rain: boolean
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** Seeded weather for a region and hour. Same inputs always return the same sky. */
export function weatherFor(
  regionId: string,
  hour: number,
  seed: number,
  timeOfDay: AmbientTimeOfDay = "afternoon",
): WorldWeatherState {
  const visual = worldRegionVisual(regionId)
  const bias = visual ? { rain: visual.rainBias, fog: visual.fogBias } : { rain: 0.18, fog: 0.16 }
  const roll = mulberry32(seed + Math.floor(hour) * 17 + regionId.length * 31)()
  const dawnFog = timeOfDay === "dawn" || timeOfDay === "night" ? 0.12 : 0
  let kind: WorldWeatherKind = "clear"
  if (roll < bias.rain) kind = "rain"
  else if (roll < bias.rain + bias.fog + dawnFog) kind = "fog"
  const fogAlpha = kind === "fog" ? 0.34 : kind === "rain" ? 0.16 : timeOfDay === "dawn" ? 0.12 : 0.04
  return { kind, regionId, hour, fogAlpha, rain: kind === "rain" }
}

export function publishWorldWeather(scene: unknown, weather: WorldWeatherState): void {
  if (!scene || typeof scene !== "object") return
  const record = scene as {
    worldWeather?: WorldWeatherState
    registry?: { set?: (key: string, value: unknown) => unknown }
    game?: { registry?: { set?: (key: string, value: unknown) => unknown } }
  }
  record.worldWeather = weather
  record.registry?.set?.("worldWeather", weather)
  record.game?.registry?.set?.("worldWeather", weather)
}
