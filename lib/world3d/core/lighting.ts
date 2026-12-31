import type { TimeOfDay, Weather } from "@/lib/world3d/types"

export interface LightingPreset {
  sky: string
  skyTop: string
  skyMid: string
  skyHorizon: string
  fogColor: string
  fogDensity: number
  fogNear: number
  fogFar: number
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
  fillIntensity: number
  characterLight: number
}

const TIME_BASE: Record<
  TimeOfDay,
  Omit<LightingPreset, "fogDensity" | "fogNear" | "fogFar" | "wetness" | "rain" | "rainIntensity">
> = {
    dawn: {
      sky: "#c9a08a",
      skyTop: "#3d4e72",
      skyMid: "#c9a08a",
      skyHorizon: "#f0c4a0",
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
      fillIntensity: 0.42,
      characterLight: 0.55,
    },
    day: {
      sky: "#8eb4c8",
      skyTop: "#4d86ad",
      skyMid: "#8eb4c8",
      skyHorizon: "#d5e4ea",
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
      fillIntensity: 0.38,
      characterLight: 0.2,
    },
    dusk: {
      sky: "#6a3d58",
      skyTop: "#1c1430",
      skyMid: "#6a3d58",
      skyHorizon: "#e08a52",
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
      fillIntensity: 0.62,
      characterLight: 1.35,
    },
    night: {
      sky: "#0b1220",
      skyTop: "#050814",
      skyMid: "#101a30",
      skyHorizon: "#2c3d5c",
      fogColor: "#121a2c",
      ambient: "#8aa0c8",
      ambientIntensity: 0.36,
      hemiSky: "#4a6494",
      hemiGround: "#1a2230",
      hemiIntensity: 0.52,
      sun: "#9eb0d8",
      sunIntensity: 0.26,
      sunPosition: [8, 16, -10],
      lanternIntensity: 8.4,
      lanternDistance: 16,
      lanternDecay: 1.4,
      lanternsOn: true,
      exposure: 1.08,
      vignette: 0.5,
      contactOpacity: 0.28,
      stars: true,
      waterColor: "#0e2a3c",
      bloomThreshold: 0.42,
      bloomIntensity: 1.05,
      fillIntensity: 0.78,
      characterLight: 1.85,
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
  const fogColor = weather === "fog" ? mixHex(base.fogColor, "#9aa4ae", 0.45) : base.fogColor
  const skyMix = weather === "storm" ? 0.4 : weather === "fog" ? 0.35 : weather === "rain" ? 0.18 : 0
  const skyTarget = weather === "storm" ? "#1a2230" : fogColor

  return {
    ...base,
    fogDensity,
    fogNear: weather === "fog" ? 10 : 18,
    fogFar: Math.max(36, Math.min(160, 2.1 / Math.max(fogDensity, 0.004))),
    fogColor,
    sky: mixHex(base.sky, skyTarget, skyMix),
    skyTop: mixHex(base.skyTop, skyTarget, skyMix),
    skyMid: mixHex(base.skyMid, skyTarget, skyMix),
    skyHorizon: mixHex(base.skyHorizon, skyTarget, skyMix * 0.7),
    sunIntensity: base.sunIntensity * dim,
    ambientIntensity: base.ambientIntensity * (weather === "storm" ? 0.8 : 1),
    wetness,
    rain,
    rainIntensity,
    lanternsOn: base.lanternsOn || weather === "storm" || timeOfDay === "dusk",
    lanternIntensity:
      base.lanternIntensity * (weather === "storm" ? 1.15 : 1) + (rain && !base.lanternsOn ? 0.4 : 0),
    bloomIntensity: base.bloomIntensity * (base.lanternsOn || rain ? 1 : 0.7),
    fillIntensity: base.fillIntensity * (weather === "storm" ? 0.85 : 1),
    characterLight: base.characterLight * (weather === "storm" ? 1.1 : 1),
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
