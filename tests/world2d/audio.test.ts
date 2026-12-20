// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { prefersM4a, resolveAmbientName, resolveSfxName } from "@/lib/world2d/audio/catalog"
import { distanceFalloff, mixAmbientVolume, radiusTilesToPx } from "@/lib/world2d/audio/falloff"
import {
  AUDIO_MUTE_STORAGE_KEY,
  nextMutePreferenceOnToggle,
  playbackMuted,
  readMutedPreference,
  writeMutedPreference,
  type MuteStorage,
} from "@/lib/world2d/audio/mute"
import { createAudio, resetWorld2dAudioRuntimeForTests } from "@/lib/world2d/audio"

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

  it("lets the first tap unlock without toggling mute", () => {
    expect(nextMutePreferenceOnToggle({ unlockedBeforeGesture: false, preference: null })).toEqual({
      unlockOnly: true,
      muted: false,
    })
    expect(nextMutePreferenceOnToggle({ unlockedBeforeGesture: true, preference: false })).toEqual({
      unlockOnly: false,
      muted: true,
    })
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

  it("stays silent and does not fetch when no ambient track is present", async () => {
    installFakeAudioContext()
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }))
    vi.stubGlobal("fetch", fetchMock)
    const audio = createAudio({})
    audio.setAmbient("harbor-waves", 1)
    audio.sfx("ui-blip")
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(fetchMock).not.toHaveBeenCalled()
    audio.mute(true)
    audio.mute(false)
    audio.destroy()
  })

  it("audio toggle source keeps a 44px tap target", () => {
    const src = readFileSync(join(process.cwd(), "components/world2d/audio-toggle.tsx"), "utf8")
    expect(src).toContain("MIN_UI_TAP_TARGET_CSS_PX")
    expect(src).toContain("minHeight: MIN_UI_TAP_TARGET_CSS_PX")
  })
})

describe("world2d audio unlock and mute button", () => {
  beforeEach(() => {
    resetWorld2dAudioRuntimeForTests()
    window.localStorage.clear()
    document.body.innerHTML = ""
  })

  afterEach(() => {
    document.querySelectorAll("[data-world2d-audio-toggle]").forEach((node) => node.remove())
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("unlocks on the first mute-button tap without muting, then toggles on the next tap", async () => {
    installFakeAudioContext()
    const audio = createAudio({})
    const button = document.querySelector("[data-world2d-audio-toggle]") as HTMLButtonElement
    expect(button).toBeTruthy()

    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))
    button.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(window.localStorage.getItem(AUDIO_MUTE_STORAGE_KEY)).not.toBe("1")
    expect(button.getAttribute("aria-pressed")).toBe("false")

    await new Promise((resolve) => setTimeout(resolve, 0))
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))
    button.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(window.localStorage.getItem(AUDIO_MUTE_STORAGE_KEY)).toBe("1")
    expect(button.getAttribute("aria-pressed")).toBe("true")
    audio.destroy()
  })

  it("keeps the mute hook usable and starts no loop when no track is present", async () => {
    const ctx = installFakeAudioContext()
    const fetchMock = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }))
    vi.stubGlobal("fetch", fetchMock)
    const audio = createAudio({})
    audio.setAmbient("harbor-waves", 1)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(fetchMock).not.toHaveBeenCalled()
    expect(ctx.decodeCalls).toBe(0)
    expect(ctx.startCalls).toBe(0)

    window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))
    expect(ctx.decodeCalls).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(() => audio.sfx("ui-blip")).not.toThrow()
    audio.mute(true)
    expect(window.localStorage.getItem(AUDIO_MUTE_STORAGE_KEY)).toBe("1")
    audio.destroy()
  })
})

type FakeAudioContext = {
  state: string
  currentTime: number
  destination: object
  resumeCalls: number
  startCalls: number
  decodeCalls: number
  throwOnStart: boolean
  resume: () => Promise<void>
  suspend: () => Promise<void>
  close: () => Promise<void>
  createGain: () => { gain: { value: number; setTargetAtTime: () => void }; connect: () => void }
  createBuffer: () => object
  createBufferSource: () => {
    buffer: unknown
    loop: boolean
    connect: () => void
    disconnect: () => void
    stop: () => void
    start: () => void
  }
  decodeAudioData: () => Promise<object>
}

function installFakeAudioContext(): FakeAudioContext {
  const ctx: FakeAudioContext = {
    state: "suspended",
    currentTime: 0,
    destination: {},
    resumeCalls: 0,
    startCalls: 0,
    decodeCalls: 0,
    throwOnStart: false,
    resume() {
      ctx.resumeCalls += 1
      ctx.state = "running"
      return Promise.resolve()
    },
    suspend() {
      ctx.state = "suspended"
      return Promise.resolve()
    },
    close() {
      return Promise.resolve()
    },
    createGain() {
      return {
        gain: { value: 0, setTargetAtTime() {} },
        connect() {},
      }
    },
    createBuffer() {
      return {}
    },
    createBufferSource() {
      return {
        buffer: null,
        loop: false,
        connect() {},
        disconnect() {},
        stop() {},
        start() {
          ctx.startCalls += 1
          if (ctx.throwOnStart) throw new Error("InvalidStateError")
        },
      }
    },
    decodeAudioData() {
      ctx.decodeCalls += 1
      return Promise.resolve({})
    },
  }
  vi.stubGlobal(
    "AudioContext",
    class {
      constructor() {
        return ctx
      }
    },
  )
  return ctx
}
