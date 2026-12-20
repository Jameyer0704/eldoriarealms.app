export const AUDIO_MUTE_STORAGE_KEY = "eldoria.world2d.audio.muted"
export const AUDIO_MUTE_EVENT = "eldoria-world2d-audio-mute"

export type MuteStorage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** `null` means the player has not chosen yet. */
export function readMutedPreference(storage: MuteStorage | null | undefined): boolean | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(AUDIO_MUTE_STORAGE_KEY)
    if (raw === "1" || raw === "true") return true
    if (raw === "0" || raw === "false") return false
    return null
  } catch {
    return null
  }
}

export function writeMutedPreference(storage: MuteStorage | null | undefined, muted: boolean): void {
  if (!storage) return
  try {
    storage.setItem(AUDIO_MUTE_STORAGE_KEY, muted ? "1" : "0")
  } catch {
    // Private mode and quota errors keep the in-memory mute state.
  }
}

/**
 * Playback stays muted until the first user gesture.
 * After unlock, an unset preference defaults to unmuted.
 */
export function playbackMuted(options: {
  unlocked: boolean
  preference: boolean | null
  forcedMute?: boolean
}): boolean {
  if (!options.unlocked) return true
  if (options.forcedMute) return true
  if (options.preference === null) return false
  return options.preference
}

/**
 * First tap unlocks audio and leaves the mute preference unchanged.
 * Later taps toggle mute.
 */
export function nextMutePreferenceOnToggle(options: {
  unlockedBeforeGesture: boolean
  preference: boolean | null
}): { unlockOnly: boolean; muted: boolean } {
  if (!options.unlockedBeforeGesture) {
    return { unlockOnly: true, muted: options.preference === true }
  }
  return { unlockOnly: false, muted: !(options.preference === true) }
}

export function browserMuteStorage(): MuteStorage | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}
