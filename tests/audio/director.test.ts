// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AudioDirector, resetAudioDirectorForTests } from "@/lib/audio/director"
import { AUDIO_MUTE_STORAGE_KEY } from "@/lib/audio/settings"

type FakeNode = {
  connect: () => FakeNode
  disconnect: () => void
}

function installFakeAudioContext() {
  const started: string[] = []
  const ctx = {
    state: "suspended" as string,
    currentTime: 0,
    destination: {},
    resumeCalls: 0,
    decodeCalls: 0,
    listener: {
      positionX: { value: 0 },
      positionY: { value: 0 },
      positionZ: { value: 0 },
      forwardX: { value: 0 },
      forwardY: { value: 0 },
      forwardZ: { value: -1 },
      upX: { value: 0 },
      upY: { value: 1 },
      upZ: { value: 0 },
    },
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
      ctx.state = "closed"
      return Promise.resolve()
    },
    createGain() {
      const node: FakeNode & { gain: { value: number; setTargetAtTime: () => void; linearRampToValueAtTime: () => void; cancelScheduledValues: () => void; setValueAtTime: () => void } } = {
        gain: {
          value: 1,
          setTargetAtTime() {},
          linearRampToValueAtTime() {},
          cancelScheduledValues() {},
          setValueAtTime() {},
        },
        connect() {
          return node
        },
        disconnect() {},
      }
      return node
    },
    createBufferSource() {
      const node = {
        buffer: null as unknown,
        loop: false,
        connect() {
          return node
        },
        disconnect() {},
        start() {
          started.push("start")
        },
        stop() {},
      }
      return node
    },
    createPanner() {
      const node = {
        panningModel: "HRTF",
        distanceModel: "inverse",
        refDistance: 1,
        maxDistance: 100,
        rolloffFactor: 1,
        positionX: { value: 0 },
        positionY: { value: 0 },
        positionZ: { value: 0 },
        connect() {
          return node
        },
        disconnect() {},
      }
      return node
    },
    decodeAudioData() {
      ctx.decodeCalls += 1
      return Promise.resolve({ duration: 0.2, length: 8, numberOfChannels: 1, sampleRate: 44100 })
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
  return { ctx, started }
}

describe("AudioDirector", () => {
  beforeEach(() => {
    resetAudioDirectorForTests()
    window.localStorage.clear()
  })

  afterEach(() => {
    resetAudioDirectorForTests()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("stays silent before unlock and does not fetch clips", async () => {
    installFakeAudioContext()
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const director = new AudioDirector()
    director.emit("ui:click")
    director.emit("combat:hit")
    await Promise.resolve()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(director.snapshot().unlocked).toBe(false)
    director.dispose()
  })

  it("unlocks on the first gesture, then plays emitted events", async () => {
    const { ctx, started } = installFakeAudioContext()
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(16),
      })),
    )
    const director = new AudioDirector()
    await director.unlock()
    expect(ctx.resumeCalls).toBeGreaterThan(0)
    expect(director.snapshot().unlocked).toBe(true)
    director.emit("ui:click")
    await vi.waitFor(() => expect(started.length).toBeGreaterThan(0))
    director.dispose()
  })

  it("respects persisted mute and skips looping beds when reduced audio is on", async () => {
    installFakeAudioContext()
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(16),
      })),
    )
    window.localStorage.setItem(AUDIO_MUTE_STORAGE_KEY, "1")
    const director = new AudioDirector()
    await director.unlock()
    expect(director.snapshot().muted).toBe(true)
    director.setMuted(false)
    director.setReducedAudio(true)
    director.setLocation("loc-harbor-docks")
    director.setMood("explore")
    await Promise.resolve()
    expect(director.snapshot().reducedAudio).toBe(true)
    expect(director.snapshot().musicClipId).toBeNull()
    director.dispose()
  })

  it("crossfades music by location and mood, and shortens fades for reduced motion", async () => {
    installFakeAudioContext()
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(16),
      })),
    )
    const director = new AudioDirector()
    await director.unlock()
    director.setLocation("loc-salt-market")
    await vi.waitFor(() => expect(director.snapshot().musicClipId).toBe("music-explore-market"))
    director.setMood("combat")
    await vi.waitFor(() => expect(director.snapshot().musicClipId).toBe("music-combat"))
    director.setReducedMotion(true)
    expect(director.crossfadeSeconds()).toBeLessThan(0.3)
    director.setReducedMotion(false)
    expect(director.crossfadeSeconds()).toBeGreaterThan(0.8)
    director.dispose()
  })

  it("drives a positional listener from a three.js-like camera pose", async () => {
    const { ctx } = installFakeAudioContext()
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(16),
      })),
    )
    const director = new AudioDirector()
    await director.unlock()
    director.setListenerPose({
      position: [3, 1.6, -2],
      forward: [0, 0, -1],
      up: [0, 1, 0],
    })
    expect(ctx.listener.positionX.value).toBe(3)
    expect(ctx.listener.positionZ.value).toBe(-2)
    director.playAt("combat:hit", [4, 0, -2])
    director.dispose()
  })
})
