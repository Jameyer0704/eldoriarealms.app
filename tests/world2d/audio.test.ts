import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { prefersM4a, resolveAmbientName, resolveSfxName } from "@/lib/world2d/audio/catalog"
import { distanceFalloff, mixAmbientVolume, radiusTilesToPx } from "@/lib/world2d/audio/falloff"
import {
  AUDIO_MUTE_STORAGE_KEY,
  playbackMuted,
  readMutedPreference,
  writeMutedPreference,
  type MuteStorage,
} from "@/lib/world2d/audio/mute"
import { createAudio } from "@/lib/world2d/audio"

function memoryStorage(initial?: Record<string, string>): MuteStorage {
  const data = { ...(initial ?? {}) }
  return {
    getItem: (key) => (key in data ? data[key]! : null),
    setItem: (key, value) => {
      data[key] = value
    },
  }
}

describe("world2d audio falloff", () => {
  it("is full at the source, silent at the radius, and squared in between", () => {
    expect(distanceFalloff(0, 100)).toBe(1)
    expect(distanceFalloff(100, 100)).toBe(0)
    expect(distanceFalloff(150, 100)).toBe(0)
    expect(distanceFalloff(50, 100)).toBeCloseTo(0.25, 5)
    expect(mixAmbientVolume(0.8, 0.5)).toBeCloseTo(0.4, 5)
    expect(radiusTilesToPx(4, 32)).toBe(128)
  })
})

describe("world2d audio mute persistence", () => {
  it("defaults to muted until the first gesture, then follows storage", () => {
    const storage = memoryStorage()
    expect(readMutedPreference(storage)).toBeNull()
    expect(playbackMuted({ unlocked: false, preference: null })).toBe(true)
    expect(playbackMuted({ unlocked: true, preference: null })).toBe(false)

    writeMutedPreference(storage, true)
    expect(storage.getItem(AUDIO_MUTE_STORAGE_KEY)).toBe("1")
    expect(readMutedPreference(storage)).toBe(true)
    expect(playbackMuted({ unlocked: true, preference: true })).toBe(true)

    writeMutedPreference(storage, false)
    expect(readMutedPreference(storage)).toBe(false)
    expect(playbackMuted({ unlocked: true, preference: false })).toBe(false)
    expect(playbackMuted({ unlocked: false, preference: false })).toBe(true)
  })
})

describe("world2d audio catalog and assets", () => {
  it("resolves ambient and sfx aliases", () => {
    expect(resolveAmbientName("gulls")).toBe("harbor-gulls")
    expect(resolveAmbientName("tavern")).toBe("tavern-murmur")
    expect(resolveSfxName("door")).toBe("door-open")
    expect(resolveSfxName("grass")).toBe("footstep-grass")
    expect(prefersM4a("probably", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe(true)
    expect(prefersM4a("probably", "Mozilla/5.0 Chrome/120")).toBe(false)
  })

  it("createAudio exposes the contract methods", () => {
    const audio = createAudio({})
    expect(typeof audio.sfx).toBe("function")
    expect(typeof audio.setAmbient).toBe("function")
    expect(typeof audio.mute).toBe("function")
    audio.mute(true)
    audio.destroy()
  })

  it("ships credited CC0 ogg and m4a files under the size caps", () => {
    const dir = join(process.cwd(), "public/world/audio")
    const credits = readFileSync(join(dir, "CREDITS.md"), "utf8")
    const files = readdirSync(dir).filter((name) => name.endsWith(".ogg") || name.endsWith(".m4a"))
    expect(files.length).toBe(20)
    let total = 0
    for (const file of files) {
      const size = statSync(join(dir, file)).size
      total += size
      expect(size, file).toBeLessThanOrEqual(250 * 1024)
      expect(credits).toContain(file)
      expect(credits).toMatch(/CC0/)
    }
    expect(total).toBeLessThanOrEqual(2 * 1024 * 1024)
    expect(credits).toContain("https://kenney.nl/assets/rpg-audio")
    expect(credits).toContain("https://freesound.org/people/dazzamoo/sounds/651364/")
  })

  it("audio toggle source keeps a 44px tap target", () => {
    const src = readFileSync(join(process.cwd(), "components/world2d/audio-toggle.tsx"), "utf8")
    expect(src).toContain("MIN_UI_TAP_TARGET_CSS_PX")
    expect(src).toContain("minHeight: MIN_UI_TAP_TARGET_CSS_PX")
  })
})
