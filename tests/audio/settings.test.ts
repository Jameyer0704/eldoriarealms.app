// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import {
  AUDIO_MUTE_STORAGE_KEY,
  AUDIO_REDUCED_STORAGE_KEY,
  AUDIO_VOLUME_STORAGE_KEY,
  defaultAudioSettings,
  playbackSilenced,
  readAudioSettings,
  writeAudioSettings,
} from "@/lib/audio/settings"
import { pickAudioExtension, prefersAac } from "@/lib/audio/format"
import { distanceGain } from "@/lib/audio/positional"

afterEach(() => {
  window.localStorage.clear()
})

describe("game audio settings", () => {
  it("defaults to muted until unlock, then follows persisted mute and volume", () => {
    expect(readAudioSettings(window.localStorage)).toEqual(defaultAudioSettings())
    expect(playbackSilenced({ unlocked: false, muted: false, reducedAudio: false })).toBe(true)
    expect(playbackSilenced({ unlocked: true, muted: false, reducedAudio: false })).toBe(false)

    writeAudioSettings(window.localStorage, {
      ...defaultAudioSettings(),
      muted: true,
      master: 0.4,
      music: 0.5,
      sfx: 0.8,
      ambient: 0.3,
      reducedAudio: true,
    })
    expect(window.localStorage.getItem(AUDIO_MUTE_STORAGE_KEY)).toBe("1")
    expect(window.localStorage.getItem(AUDIO_VOLUME_STORAGE_KEY)).toContain("0.4")
    expect(window.localStorage.getItem(AUDIO_REDUCED_STORAGE_KEY)).toBe("1")
    expect(readAudioSettings(window.localStorage)).toMatchObject({
      muted: true,
      master: 0.4,
      music: 0.5,
      sfx: 0.8,
      ambient: 0.3,
      reducedAudio: true,
    })
  })

  it("picks AAC on iPhone and OGG elsewhere, and falls off with distance", () => {
    expect(prefersAac("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", "probably")).toBe(true)
    expect(prefersAac("Mozilla/5.0 Chrome/120", "probably")).toBe(false)
    expect(pickAudioExtension({ userAgent: "Mozilla/5.0 Chrome/120", canPlayOgg: "probably" })).toBe("ogg")
    expect(pickAudioExtension({ userAgent: "iPhone", canPlayOgg: "" })).toBe("m4a")
    expect(distanceGain(0, 24)).toBe(1)
    expect(distanceGain(24, 24)).toBe(0)
    expect(distanceGain(12, 24)).toBeCloseTo(0.25, 5)
  })
})
