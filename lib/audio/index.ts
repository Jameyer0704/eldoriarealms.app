export type {
  AudioBus,
  AudioClip,
  AudioEmitPayload,
  AudioExtension,
  AudioMood,
  AudioSettings,
  AudioSnapshot,
  FootstepSurface,
  ListenerPose,
  LocationAudioDef,
  Vec3Like,
} from "./types"

export {
  AUDIO_EVENTS,
  AUDIO_CLIPS,
  FIRST_LOAD_CLIP_IDS,
  LOCATION_AUDIO,
  MOODS,
  SURFACES,
  clipById,
  clipUrl,
  clipsForEvent,
  locationAudio,
  musicClipFor,
  resolveLocationId,
  resolveMood,
  resolveSurface,
} from "./catalog"

export {
  AUDIO_MUTE_STORAGE_KEY,
  AUDIO_REDUCED_STORAGE_KEY,
  AUDIO_SETTINGS_EVENT,
  AUDIO_VOLUME_STORAGE_KEY,
  defaultAudioSettings,
  playbackSilenced,
  readAudioSettings,
  writeAudioSettings,
} from "./settings"

export { pickAudioExtension, prefersAac } from "./format"
export { distanceGain, listenerPoseFromCamera } from "./positional"
export { AudioDirector, getAudioDirector, resetAudioDirectorForTests } from "./director"
export { useAudio } from "./use-audio"

import { getAudioDirector } from "./director"
import type { AudioEmitPayload } from "./types"

export const audio = {
  emit(event: string, payload?: AudioEmitPayload) {
    getAudioDirector().emit(event, payload)
  },
  unlock() {
    return getAudioDirector().unlock()
  },
  setMuted(muted: boolean) {
    getAudioDirector().setMuted(muted)
  },
  setLocation(locationId: string) {
    getAudioDirector().setLocation(locationId)
  },
  setMood(mood: string) {
    getAudioDirector().setMood(mood)
  },
  director() {
    return getAudioDirector()
  },
}
