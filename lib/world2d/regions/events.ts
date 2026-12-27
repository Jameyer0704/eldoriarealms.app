import { requestWorldEncounter } from "@/lib/world2d/regions/hooks"
import type { WorldEncounterRequest } from "@/lib/world2d/regions/types"
import type { WorldWeatherKind } from "@/lib/world2d/ambient/weather"

export type WorldEventRoll = {
  event: WorldEncounterRequest | null
  weatherShift: WorldWeatherKind | null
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

/**
 * Seeded world events. Encounters and merchants are handed to Codex through
 * `requestWorldEncounter`. Weather shifts stay in WORLD.
 */
export function rollWorldEvent(options: {
  regionId: string
  seed: number
  hour: number
  tileX: number
  tileY: number
}): WorldEventRoll {
  const rand = mulberry32(options.seed + Math.floor(options.hour) * 101)
  const roll = rand()
  if (roll < 0.08) {
    return {
      event: {
        id: `${options.regionId}-encounter-${options.seed}-${Math.floor(options.hour)}`,
        regionId: options.regionId,
        kind: "encounter",
        seed: options.seed,
        tileX: options.tileX,
        tileY: options.tileY,
      },
      weatherShift: null,
    }
  }
  if (roll < 0.12) {
    return {
      event: {
        id: `${options.regionId}-merchant-${options.seed}-${Math.floor(options.hour)}`,
        regionId: options.regionId,
        kind: "merchant",
        seed: options.seed,
        tileX: options.tileX,
        tileY: options.tileY,
      },
      weatherShift: null,
    }
  }
  if (roll < 0.2) {
    const weatherRoll = rand()
    return {
      event: null,
      weatherShift: weatherRoll < 0.45 ? "rain" : weatherRoll < 0.8 ? "fog" : "clear",
    }
  }
  return { event: null, weatherShift: null }
}

export function dispatchWorldEvent(roll: WorldEventRoll): boolean {
  if (!roll.event) return false
  return requestWorldEncounter(roll.event)
}
