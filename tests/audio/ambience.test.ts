import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  AMBIENCE_RECIPES,
  DEFAULT_AMBIENCE_PREFERENCE,
  fillNoiseChannel,
  parseAmbiencePreference,
  pauseAmbience,
  startAmbience,
} from "@/lib/audio/ambience"

const SCENES = ["hearth", "rain", "forest", "cavern"] as const

describe("ambience recipes", () => {
  it("keeps every bed quiet and slow", () => {
    expect(AMBIENCE_RECIPES.hearth.label).toBe("Tavern Hearth")
    expect(AMBIENCE_RECIPES.rain.label).toBe("Gentle Rain")
    expect(AMBIENCE_RECIPES.forest.label).toBe("Ancient Forest Wind")
    expect(AMBIENCE_RECIPES.cavern.label).toBe("Deep Cavern")
    for (const id of SCENES) {
      const recipe = AMBIENCE_RECIPES[id]
      expect(recipe.peakGain).toBeGreaterThan(0)
      expect(recipe.peakGain).toBeLessThanOrEqual(0.05)
      expect(recipe.lfoFrequency).toBeGreaterThan(0)
      expect(recipe.lfoFrequency).toBeLessThanOrEqual(0.2)
      expect(recipe.lfoDepth).toBeGreaterThan(0)
      expect(recipe.filterFrequency).toBeGreaterThan(40)
      expect(["lowpass", "bandpass"]).toContain(recipe.filterType)
      expect(["white", "brown"]).toContain(recipe.noiseColor)
    }
  })

  it("builds finite noise and a smoother brown bed", () => {
    const white = new Float32Array(4000)
    const brown = new Float32Array(4000)
    fillNoiseChannel(white, "white", 1)
    fillNoiseChannel(brown, "brown", 1)
    const rough = (data: Float32Array) => {
      let sum = 0
      for (let i = 1; i < data.length; i++) sum += Math.abs(data[i]! - data[i - 1]!)
      return sum / (data.length - 1)
    }
    for (const sample of white) {
      expect(Number.isFinite(sample)).toBe(true)
      expect(Math.abs(sample)).toBeLessThanOrEqual(1)
    }
    for (const sample of brown) expect(Number.isFinite(sample)).toBe(true)
    expect(rough(brown)).toBeLessThan(rough(white))
  })

  it("parses a saved scene and never restores playback", () => {
    expect(parseAmbiencePreference(null)).toEqual(DEFAULT_AMBIENCE_PREFERENCE)
    expect(parseAmbiencePreference("nope")).toEqual(DEFAULT_AMBIENCE_PREFERENCE)
    expect(parseAmbiencePreference(JSON.stringify({ scene: "rain", volume: 12, playing: true }))).toEqual({
      scene: "rain",
      volume: 12,
    })
    expect(parseAmbiencePreference(JSON.stringify({ scene: "thunder", volume: 400 }))).toEqual({
      scene: "off",
      volume: 100,
    })
    expect(parseAmbiencePreference(JSON.stringify({ scene: "hearth", volume: -4 }))).toEqual({
      scene: "hearth",
      volume: 0,
    })
    expect(startAmbience("hearth")).toBe("unavailable")
    expect(() => pauseAmbience()).not.toThrow()
  })

  it("keeps the graph local and the resume path out of the visibility handler", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "lib/audio/ambience.ts"), "utf8")
    expect(src).not.toMatch(/\.mp3|\.wav|\.ogg|\.m4a|fetch\(|new Audio\(/)
    expect(src).toMatch(/webkitAudioContext/)
    expect(src).toMatch(/linearRampToValueAtTime/)
    expect(src).toMatch(/visibilitychange/)
    expect(src).toMatch(/lfoGain\.connect\(filter\.frequency\)/)
    expect(src).not.toMatch(/lfo\.connect\(ctx\.destination\)|lfo\.connect\(master\)/)
    const bodyStart = src.indexOf("function onVisibility")
    const bodyEnd = src.indexOf("}", bodyStart)
    const handler = src.slice(bodyStart, bodyEnd)
    expect(handler).not.toMatch(/resume\(|startAmbience|webkitAudioContext|new Ctor/)
    expect(src).toMatch(/export function startAmbience/)
    expect(src).not.toMatch(/useEffect/)
  })
})