import type { ParsedAmbientSource } from "@/lib/world2d/ambient/objects"

export type World2dAudioHandle = {
  sfx(name: string): void
  setAmbient(name: string, vol: number): void
  mute(muted: boolean): void
  destroy(): void
  bindAmbientSources(sources: ParsedAmbientSource[]): void
  setListener(x: number, y: number): void
  unlock(): void
}

const handles = new WeakMap<object, World2dAudioHandle>()

export function registerAudioHandle(scene: object, handle: World2dAudioHandle): void {
  handles.set(scene, handle)
}

export function getAudioHandle(scene: object): World2dAudioHandle | undefined {
  return handles.get(scene)
}

export function unregisterAudioHandle(scene: object): void {
  handles.delete(scene)
}
