import type { TimeOfDay, Weather } from "@/lib/world3d/types"

export interface LightingPreset {
  sky: string
  fogColor: string
  fogDensity: number
  ambient: string
  ambientIntensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  sun: string
  sunIntensity: number
  sunPosition: [number, number, number]
  lanternIntensity: number
  lanternDistance: number
  lanternDecay: number
  lanternsOn: boolean
  exposure: number
  vignette: number
  contactOpacity: number
  wetness: number
  rain: boolean
  rainIntensity: number
  stars: boolean
  waterColor: string
  bloomThreshold: number
  bloomIntensity: number
}

const TIME_BASE: Record<TimeOfDay, Omit<LightingPreset, "fogDensity" | "wetness" | "rain" | "rainIntensity">> =
  {
    dawn: {
      sky: "#c9a08a",
      fogColor: "#c4a090",
      ambient: "#f0d2c0",
      ambientIntensity: 0.38,
      hemiSky: "#f2c8b0",
      hemiGround: "#4a3a38",
      hemiIntensity: 0.55,
      sun: "#ffd0a8",
      sunIntensity: 1.15,
      sunPosition: [-18, 10, 8],
      lanternIntensity: 1.4,
      lanternDistance: 12,
      lanternDecay: 1.55,
      lanternsOn: true,
      exposure: 1.05,
      vignette: 0.42,
      contactOpacity: 0.32,
      stars: false,
      waterColor: "#3d6a78",
      bloomThreshold: 0.72,
      bloomIntensity: 0.45,
    },
    day: {
      sky: "#8eb4c8",
      fogColor: "#b7c9d2",
      ambient: "#f4efe4",
      ambientIntensity: 0.48,
      hemiSky: "#d7e6ee",
      hemiGround: "#5a5348",
      hemiIntensity: 0.7,
      sun: "#fff4dc",
      sunIntensity: 1.55,
      sunPosition: [12, 22, 8],
      lanternIntensity: 0.2,
      lanternDistance: 10,
      lanternDecay: 1.7,
      lanternsOn: false,
      exposure: 1.0,
      vignette: 0.34,
      contactOpacity: 0.38,
      stars: false,
      waterColor: "#2f6a78",
      bloomThreshold: 0.88,
      bloomIntensity: 0.22,
    },
    dusk: {
      sky: "#6a3d58",
      fogColor: "#6a4458",
      ambient: "#e8b48a",
      ambientIntensity: 0.4,
      hemiSky: "#c4786a",
      hemiGround: "#2a1c28",
      hemiIntensity: 0.48,
      sun: "#ff9a5a",
      sunIntensity: 0.92,
      sunPosition: [-20, 6, -6],
      lanternIntensity: 3.4,
      lanternDistance: 15,
      lanternDecay: 1.45,
      lanternsOn: true,
      exposure: 1.1,
      vignette: 0.46,
      contactOpacity: 0.3,
      stars: false,
      waterColor: "#2a5870",
      bloomThreshold: 0.55,
      bloomIntensity: 0.85,
    },
    night: {
      sky: "#152038",
      fogColor: "#1a2740",
      ambient: "#a8b8dc",
      ambientIntensity: 0.7,
      hemiSky: "#7a94cc",
      hemiGround: "#3c4a60",
      hemiIntensity: 0.88,
      sun: "#c9d6f6",
      sunIntensity: 0.78,
      sunPosition: [8, 16, -10],
      lanternIntensity: 7.2,
      lanternDistance: 18,
      lanternDecay: 1.35,
      lanternsOn: true,
      exposure: 1.22,
      vignette: 0.38,
      contactOpacity: 0.18,
      stars: true,
      waterColor: "#1c4460",
      bloomThreshold: 0.5,
      bloomIntensity: 0.92,
    },
  }

const WEATHER_FOG: Record<Weather, number> = {
  clear: 0.012,
  fog: 0.038,
  rain: 0.022,
  storm: 0.03,
}

export function lightingPreset(timeOfDay: TimeOfDay, weather: Weather): LightingPreset {
  const base = TIME_BASE[timeOfDay]
  const wetness = weather === "rain" ? 0.72 : weather === "storm" ? 0.92 : weather === "fog" ? 0.18 : 0
  const rain = weather === "rain" || weather === "storm"
  const rainIntensity = weather === "storm" ? 1 : weather === "rain" ? 0.7 : 0
  let fogDensity = WEATHER_FOG[weather]
  if (timeOfDay === "night") fogDensity *= 1.05
  if (timeOfDay === "dusk") fogDensity *= 1.1
  if (weather === "fog") fogDensity *= 1.15

  const dim = weather === "storm" ? 0.62 : weather === "rain" ? 0.78 : weather === "fog" ? 0.84 : 1

  return {
    ...base,
    fogDensity,
    fogColor: weather === "fog" ? mixHex(base.fogColor, "#9aa4ae", 0.45) : base.fogColor,
    sky: weather === "storm" ? mixHex(base.sky, "#1a2230", 0.4) : base.sky,
    sunIntensity: base.sunIntensity * dim,
    ambientIntensity: base.ambientIntensity * (weather === "storm" ? 0.8 : 1),
    wetness,
    rain,
    rainIntensity,
    lanternsOn: base.lanternsOn || weather === "storm" || timeOfDay === "dusk",
    lanternIntensity:
      base.lanternIntensity * (weather === "storm" ? 1.15 : 1) + (rain && !base.lanternsOn ? 0.4 : 0),
    bloomIntensity: base.bloomIntensity * (base.lanternsOn || rain ? 1 : 0.7),
  }
}

export function mixHex(a: string, b: string, t: number): string {
  const pa = hexToRgb(a)
  const pb = hexToRgb(b)
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t)
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t)
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t)
  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function toHex(n: number): string {
  return n.toString(16).padStart(2, "0")
}

export function groundSheen(wetness: number): { roughness: number; metalness: number } {
  return {
    roughness: 0.86 - wetness * 0.58,
    metalness: 0.04 + wetness * 0.22,
  }
}
