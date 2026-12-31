import type { AudioSettings } from "./types"

export const AUDIO_MUTE_STORAGE_KEY = "eldoria.audio.muted"
export const AUDIO_VOLUME_STORAGE_KEY = "eldoria.audio.volume"
export const AUDIO_REDUCED_STORAGE_KEY = "eldoria.audio.reduced"
export const AUDIO_SETTINGS_EVENT = "eldoria-audio-settings"

export function defaultAudioSettings(): AudioSettings {
  return {
    muted: false,
    master: 0.85,
    music: 0.7,
    sfx: 0.9,
    ambient: 0.65,
    reducedAudio: false,
  }
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

export function readAudioSettings(storage: Pick<Storage, "getItem"> | null | undefined): AudioSettings {
  const defaults = defaultAudioSettings()
  if (!storage) return defaults
  const mutedRaw = storage.getItem(AUDIO_MUTE_STORAGE_KEY)
  const reducedRaw = storage.getItem(AUDIO_REDUCED_STORAGE_KEY)
  let volumes = {
    master: defaults.master,
    music: defaults.music,
    sfx: defaults.sfx,
    ambient: defaults.ambient,
  }
  const volumeRaw = storage.getItem(AUDIO_VOLUME_STORAGE_KEY)
  if (volumeRaw) {
    try {
      const parsed = JSON.parse(volumeRaw) as Partial<AudioSettings>
      volumes = {
        master: clamp01(parsed.master ?? defaults.master),
        music: clamp01(parsed.music ?? defaults.music),
        sfx: clamp01(parsed.sfx ?? defaults.sfx),
        ambient: clamp01(parsed.ambient ?? defaults.ambient),
      }
    } catch {
      volumes = {
        master: defaults.master,
        music: defaults.music,
        sfx: defaults.sfx,
        ambient: defaults.ambient,
      }
    }
  }
  return {
    muted: mutedRaw === "1",
    reducedAudio: reducedRaw === "1",
    ...volumes,
  }
}

export function writeAudioSettings(
  storage: Pick<Storage, "setItem"> | null | undefined,
  settings: AudioSettings,
): void {
  if (!storage) return
  storage.setItem(AUDIO_MUTE_STORAGE_KEY, settings.muted ? "1" : "0")
  storage.setItem(AUDIO_REDUCED_STORAGE_KEY, settings.reducedAudio ? "1" : "0")
  storage.setItem(
    AUDIO_VOLUME_STORAGE_KEY,
    JSON.stringify({
      master: clamp01(settings.master),
      music: clamp01(settings.music),
      sfx: clamp01(settings.sfx),
      ambient: clamp01(settings.ambient),
    }),
  )
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUDIO_SETTINGS_EVENT))
}

export function playbackSilenced(input: {
  unlocked: boolean
  muted: boolean
  reducedAudio: boolean
}): boolean {
  if (!input.unlocked) return true
  if (input.muted) return true
  return false
}

export function browserAudioStorage(): Storage | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function prefersReducedAudio(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  try {
    return window.matchMedia("(prefers-reduced-audio: reduce)").matches
  } catch {
    return false
  }
}
