export const WORLD_AUDIO_BASE = "/world/audio"

/**
 * Lyra has not shipped CC0 ambient tracks yet. The mute hook stays silent
 * until a track is registered as present. Do not add other audio here.
 */
export const WORLD2D_AUDIO_TRACKS_PRESENT = false

export function world2dAudioTracksPresent(): boolean {
  return WORLD2D_AUDIO_TRACKS_PRESENT
}

export const AMBIENT_LOOP_NAMES = [
  "harbor-waves",
  "harbor-gulls",
  "rivervale-birds",
  "rivervale-stream",
  "tavern-murmur",
] as const

export const SFX_NAMES = [
  "footstep-grass",
  "footstep-stone",
  "door-open",
  "chest-open",
  "ui-blip",
] as const

export type AmbientLoopName = (typeof AMBIENT_LOOP_NAMES)[number]
export type SfxName = (typeof SFX_NAMES)[number]
export type WorldAudioName = AmbientLoopName | SfxName

const AMBIENT_ALIASES: Record<string, AmbientLoopName> = {
  "harbor-waves": "harbor-waves",
  harbor_waves: "harbor-waves",
  waves: "harbor-waves",
  wave: "harbor-waves",
  harbor: "harbor-waves",
  "harbor-gulls": "harbor-gulls",
  harbor_gulls: "harbor-gulls",
  gulls: "harbor-gulls",
  gull: "harbor-gulls",
  seagulls: "harbor-gulls",
  "rivervale-birds": "rivervale-birds",
  rivervale_birds: "rivervale-birds",
  birds: "rivervale-birds",
  bird: "rivervale-birds",
  rivervale: "rivervale-birds",
  "rivervale-stream": "rivervale-stream",
  rivervale_stream: "rivervale-stream",
  stream: "rivervale-stream",
  river: "rivervale-stream",
  water: "rivervale-stream",
  "tavern-murmur": "tavern-murmur",
  tavern_murmur: "tavern-murmur",
  tavern: "tavern-murmur",
  murmur: "tavern-murmur",
}

const SFX_ALIASES: Record<string, SfxName> = {
  "footstep-grass": "footstep-grass",
  footstep_grass: "footstep-grass",
  grass: "footstep-grass",
  "footstep-stone": "footstep-stone",
  footstep_stone: "footstep-stone",
  stone: "footstep-stone",
  cobble: "footstep-stone",
  "door-open": "door-open",
  door_open: "door-open",
  door: "door-open",
  "chest-open": "chest-open",
  chest_open: "chest-open",
  chest: "chest-open",
  "ui-blip": "ui-blip",
  ui_blip: "ui-blip",
  ui: "ui-blip",
  blip: "ui-blip",
}

export function resolveAmbientName(name: string): AmbientLoopName | null {
  return AMBIENT_ALIASES[name.trim().toLowerCase()] ?? null
}

export function resolveSfxName(name: string): SfxName | null {
  return SFX_ALIASES[name.trim().toLowerCase()] ?? null
}

export function audioFileStem(name: WorldAudioName): string {
  return `${WORLD_AUDIO_BASE}/${name}`
}

export function prefersM4a(canPlayOgg: string, userAgent = ""): boolean {
  if (/iPad|iPhone|iPod/i.test(userAgent)) return true
  return canPlayOgg === ""
}
