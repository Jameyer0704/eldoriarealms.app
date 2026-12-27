import { createWorldClock, type WorldClockState } from "@/lib/world2d/ambient/clock"
import { applyWorldTintOrFallback, publishTimeOfDay, worldTintFor } from "@/lib/world2d/ambient/tint"
import { publishWorldWeather, weatherFor, type WorldWeatherState } from "@/lib/world2d/ambient/weather"
import { dispatchWorldEvent, rollWorldEvent } from "@/lib/world2d/regions/events"

export type LivingWorldHandle = {
  update(dtMs: number): WorldClockState
  destroy(): void
  clock: () => WorldClockState
  weather: () => WorldWeatherState
}

let activeClock = createWorldClock(14)
let activeWeather: WorldWeatherState = weatherFor("rivervale", 14, 1, "afternoon")

export function getLivingWorldClock(): WorldClockState {
  return activeClock.state()
}

export function setLivingWorldHour(hour: number): WorldClockState {
  return activeClock.setHour(hour)
}

export function getLivingWorldWeather(): WorldWeatherState {
  return activeWeather
}

function readRegionId(scene: unknown): string {
  if (!scene || typeof scene !== "object") return "rivervale"
  const record = scene as {
    regionId?: unknown
    registry?: { get?: (key: string) => unknown }
  }
  const raw = record.regionId ?? record.registry?.get?.("regionId")
  return typeof raw === "string" && raw ? raw : "rivervale"
}

/** Dev/QA only: `?ambientHour=22` pins the ambient clock so a phase can be measured. */
function pinnedAmbientHour(): number | null {
  if (typeof window === "undefined" || !window.location) return null
  const raw = new URLSearchParams(window.location.search).get("ambientHour")
  if (raw == null || raw.trim() === "") return null
  const hour = Number(raw)
  return Number.isFinite(hour) ? hour : null
}

/** Day/night clock, weather, and seeded event rolls used by startAmbient. */
export function startLivingWorld(scene: unknown, seed = 1): LivingWorldHandle {
  const pinnedHour = pinnedAmbientHour()
  activeClock = createWorldClock(pinnedHour ?? 14)
  let destroyed = false
  let lastEventHour = -1

  const apply = (state: WorldClockState) => {
    const regionId = readRegionId(scene)
    publishTimeOfDay(scene, state.timeOfDay, state.hour)
    applyWorldTintOrFallback(scene, worldTintFor(state.timeOfDay, state.hour))
    activeWeather = weatherFor(regionId, state.hour, seed, state.timeOfDay)
    publishWorldWeather(scene, activeWeather)
    const hour = Math.floor(state.hour)
    if (hour !== lastEventHour) {
      lastEventHour = hour
      const roll = rollWorldEvent({ regionId, seed, hour: state.hour, tileX: 48, tileY: 26 })
      if (roll.weatherShift) {
        const fogAlpha =
          roll.weatherShift === "fog" ? 0.34 : roll.weatherShift === "rain" ? 0.16 : activeWeather.fogAlpha
        activeWeather = {
          ...activeWeather,
          kind: roll.weatherShift,
          rain: roll.weatherShift === "rain",
          fogAlpha,
        }
        publishWorldWeather(scene, activeWeather)
      }
      dispatchWorldEvent(roll)
    }
  }

  apply(activeClock.state())

  return {
    clock: () => activeClock.state(),
    weather: () => activeWeather,
    update(dtMs: number) {
      if (destroyed) return activeClock.state()
      const state = pinnedHour == null ? activeClock.advance(dtMs) : activeClock.state()
      apply(state)
      return state
    },
    destroy() {
      destroyed = true
    },
  }
}
