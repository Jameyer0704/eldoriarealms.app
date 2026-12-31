import type { AudioExtension } from "./types"

export function prefersAac(userAgent = "", canPlayOgg = ""): boolean {
  if (/iPad|iPhone|iPod/i.test(userAgent)) return true
  return canPlayOgg === ""
}

export function pickAudioExtension(input: {
  userAgent?: string
  canPlayOgg?: string
}): AudioExtension {
  const userAgent = input.userAgent ?? (typeof navigator === "undefined" ? "" : navigator.userAgent)
  let canPlayOgg = input.canPlayOgg
  if (canPlayOgg === undefined) {
    if (typeof Audio === "undefined") canPlayOgg = "probably"
    else canPlayOgg = new Audio().canPlayType('audio/ogg; codecs="vorbis"')
  }
  return prefersAac(userAgent, canPlayOgg) ? "m4a" : "ogg"
}

export function fallbackExtension(ext: AudioExtension): AudioExtension {
  return ext === "ogg" ? "m4a" : "ogg"
}
