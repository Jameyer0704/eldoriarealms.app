export type AudioBus = "music" | "ambient" | "sfx"

export type AudioMood = "explore" | "tense" | "combat" | "romance" | "victory"

export type FootstepSurface = "wood" | "cobble" | "dirt"

export type AudioExtension = "ogg" | "m4a"

export type Vec3Like = readonly [number, number, number] | { x: number; y: number; z: number }

export interface AudioClip {
  id: string
  path: string
  bus: AudioBus
  loop: boolean
  firstLoad: boolean
  gain: number
  sourceUrl: string
}

export interface LocationAudioDef {
  locationId: string
  aliases: readonly string[]
  exploreMusic: string
  ambient: readonly string[]
  surface: FootstepSurface
}

export interface ListenerPose {
  position: Vec3Like
  forward: Vec3Like
  up: Vec3Like
}

export interface AudioEmitPayload {
  locationId?: string
  mood?: AudioMood | string
  surface?: FootstepSurface | string
  position?: Vec3Like
  gain?: number
}

export interface AudioSnapshot {
  unlocked: boolean
  muted: boolean
  reducedAudio: boolean
  reducedMotion: boolean
  master: number
  music: number
  sfx: number
  ambient: number
  locationId: string
  mood: AudioMood
  musicClipId: string | null
  ambientClipIds: string[]
}

export interface AudioSettings {
  muted: boolean
  master: number
  music: number
  sfx: number
  ambient: number
  reducedAudio: boolean
}
