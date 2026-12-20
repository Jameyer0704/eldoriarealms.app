import { audioFileStem, prefersM4a } from "@/lib/world2d/audio/catalog"
import { browserMuteStorage, readMutedPreference } from "@/lib/world2d/audio/mute"

export type World2dInteractSfx = "door-open" | "chest-open"

/** Play the shipped CC0 door or chest clip. Ambient stays on the engine audio hook. */
export function playWorld2dInteractSfx(name: World2dInteractSfx): void {
  if (typeof window === "undefined" || typeof Audio === "undefined") return
  if (readMutedPreference(browserMuteStorage()) === true) return
  const probe = document.createElement("audio")
  const ext = prefersM4a(probe.canPlayType('audio/ogg; codecs="vorbis"'), navigator.userAgent)
    ? "m4a"
    : "ogg"
  const audio = new Audio(`${audioFileStem(name)}.${ext}`)
  audio.volume = 0.7
  void audio.play().catch(() => undefined)
}
