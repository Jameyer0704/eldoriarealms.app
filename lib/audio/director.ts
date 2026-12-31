import {
  FIRST_LOAD_CLIP_IDS,
  clipById,
  clipUrl,
  clipsForEvent,
  locationAudio,
  musicClipFor,
  resolveLocationId,
  resolveMood,
  resolveSurface,
} from "./catalog"
import { fallbackExtension, pickAudioExtension } from "./format"
import { asXyz, listenerPoseFromCamera, POSITIONAL_MAX_DISTANCE } from "./positional"
import {
  browserAudioStorage,
  defaultAudioSettings,
  playbackSilenced,
  prefersReducedAudio,
  prefersReducedMotion,
  readAudioSettings,
  writeAudioSettings,
} from "./settings"
import type {
  AudioClip,
  AudioEmitPayload,
  AudioMood,
  AudioSnapshot,
  ListenerPose,
  Vec3Like,
} from "./types"

type LoopVoice = {
  clipId: string
  source: AudioBufferSourceNode
  gain: GainNode
}

type CameraLike = Parameters<typeof listenerPoseFromCamera>[0]

const CROSSFADE_SECONDS = 1.15
const REDUCED_CROSSFADE_SECONDS = 0.12

function audioCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null
  const webkit = (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return window.AudioContext ?? webkit ?? null
}

function setParam(param: AudioParam | undefined, value: number) {
  if (!param) return
  param.value = value
}

export class AudioDirector {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicBus: GainNode | null = null
  private ambientBus: GainNode | null = null
  private sfxBus: GainNode | null = null
  private unlocked = false
  private settings = defaultAudioSettings()
  private reducedMotion = false
  private locationId = "loc-harbor-docks"
  private mood: AudioMood = "explore"
  private musicVoice: LoopVoice | null = null
  private fadingMusic: LoopVoice | null = null
  private ambientVoices = new Map<string, LoopVoice>()
  private buffers = new Map<string, AudioBuffer>()
  private loading = new Map<string, Promise<AudioBuffer | null>>()
  private footstepCursor = 0
  private listeners = new Set<(snap: AudioSnapshot) => void>()
  private unlockInstalled = false
  private disposed = false
  private listenerPose: ListenerPose = {
    position: [0, 0, 0],
    forward: [0, 0, -1],
    up: [0, 1, 0],
  }

  constructor() {
    this.settings = readAudioSettings(browserAudioStorage())
    this.reducedMotion = prefersReducedMotion()
    if (prefersReducedAudio()) this.settings.reducedAudio = true
  }

  snapshot(): AudioSnapshot {
    return {
      unlocked: this.unlocked,
      muted: this.settings.muted,
      reducedAudio: this.settings.reducedAudio,
      reducedMotion: this.reducedMotion,
      master: this.settings.master,
      music: this.settings.music,
      sfx: this.settings.sfx,
      ambient: this.settings.ambient,
      locationId: this.locationId,
      mood: this.mood,
      musicClipId: this.settings.reducedAudio ? null : (this.musicVoice?.clipId ?? null),
      ambientClipIds: this.settings.reducedAudio ? [] : [...this.ambientVoices.keys()],
    }
  }

  subscribe(listener: (snap: AudioSnapshot) => void): () => void {
    this.listeners.add(listener)
    listener(this.snapshot())
    return () => this.listeners.delete(listener)
  }

  crossfadeSeconds(): number {
    return this.reducedMotion ? REDUCED_CROSSFADE_SECONDS : CROSSFADE_SECONDS
  }

  installUnlockListeners(): void {
    if (this.unlockInstalled || typeof window === "undefined") return
    this.unlockInstalled = true
    const unlock = () => {
      void this.unlock()
    }
    window.addEventListener("pointerdown", unlock, { passive: true })
    window.addEventListener("keydown", unlock)
    window.addEventListener("touchstart", unlock, { passive: true })
  }

  async unlock(): Promise<void> {
    if (this.disposed) return
    const ctx = this.ensureContext()
    if (!ctx) return
    if (ctx.state === "suspended") {
      try {
        await ctx.resume()
      } catch {
        return
      }
    }
    this.unlocked = true
    this.applyBusGains()
    this.emitSnapshot()
    void this.preload(FIRST_LOAD_CLIP_IDS)
    void this.syncBeds()
  }

  emit(event: string, payload: AudioEmitPayload = {}): void {
    if (event === "world:unlock") {
      void this.unlock()
      return
    }
    if (event === "world:location") {
      this.setLocation(payload.locationId ?? "")
      return
    }
    if (event === "world:mood") {
      this.setMood(payload.mood ?? "explore")
      return
    }
    if (event === "footstep") {
      const surface = resolveSurface(payload.surface, locationAudio(this.locationId).surface)
      this.playEvent(`footstep:${surface}`, payload)
      return
    }
    this.playEvent(event, payload)
  }

  playAt(event: string, position: Vec3Like, payload: AudioEmitPayload = {}): void {
    this.playEvent(event, { ...payload, position })
  }

  setLocation(locationId: string): void {
    this.locationId = resolveLocationId(locationId)
    this.emitSnapshot()
    void this.syncBeds()
  }

  setMood(mood: string): void {
    this.mood = resolveMood(mood)
    this.emitSnapshot()
    void this.syncBeds()
  }

  setMuted(muted: boolean): void {
    this.settings.muted = muted
    this.persist()
    this.applyBusGains()
    if (muted) this.stopBeds()
    else void this.syncBeds()
    this.emitSnapshot()
  }

  setMasterVolume(value: number): void {
    this.settings.master = clamp01(value)
    this.persist()
    this.applyBusGains()
    this.emitSnapshot()
  }

  setMusicVolume(value: number): void {
    this.settings.music = clamp01(value)
    this.persist()
    this.applyBusGains()
    this.emitSnapshot()
  }

  setSfxVolume(value: number): void {
    this.settings.sfx = clamp01(value)
    this.persist()
    this.applyBusGains()
    this.emitSnapshot()
  }

  setAmbientVolume(value: number): void {
    this.settings.ambient = clamp01(value)
    this.persist()
    this.applyBusGains()
    this.emitSnapshot()
  }

  setReducedAudio(reduced: boolean): void {
    this.settings.reducedAudio = reduced
    this.persist()
    if (reduced) this.stopBeds()
    else void this.syncBeds()
    this.emitSnapshot()
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced
    this.emitSnapshot()
  }

  setListenerPose(pose: ListenerPose): void {
    this.listenerPose = pose
    const ctx = this.ctx
    if (!ctx) return
    const [px, py, pz] = asXyz(pose.position)
    const [fx, fy, fz] = asXyz(pose.forward)
    const [ux, uy, uz] = asXyz(pose.up)
    const listener = ctx.listener as AudioListener & {
      positionX?: AudioParam
      setPosition?: (x: number, y: number, z: number) => void
      setOrientation?: (x: number, y: number, z: number, ux: number, uy: number, uz: number) => void
    }
    if (listener.positionX) {
      setParam(listener.positionX, px)
      setParam(listener.positionY, py)
      setParam(listener.positionZ, pz)
      setParam(listener.forwardX, fx)
      setParam(listener.forwardY, fy)
      setParam(listener.forwardZ, fz)
      setParam(listener.upX, ux)
      setParam(listener.upY, uy)
      setParam(listener.upZ, uz)
    } else {
      listener.setPosition?.(px, py, pz)
      listener.setOrientation?.(fx, fy, fz, ux, uy, uz)
    }
  }

  setListenerFromCamera(camera: CameraLike): void {
    this.setListenerPose(listenerPoseFromCamera(camera))
  }

  dispose(): void {
    this.disposed = true
    this.stopBeds()
    this.listeners.clear()
    if (this.ctx && this.ctx.state !== "closed") void this.ctx.close().catch(() => {})
    this.ctx = null
  }

  private persist() {
    writeAudioSettings(browserAudioStorage(), this.settings)
  }

  private emitSnapshot() {
    const snap = this.snapshot()
    for (const listener of this.listeners) listener(snap)
  }

  private silenced(): boolean {
    return playbackSilenced({
      unlocked: this.unlocked,
      muted: this.settings.muted,
      reducedAudio: this.settings.reducedAudio,
    })
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx
    const Ctor = audioCtor()
    if (!Ctor) return null
    try {
      const ctx = new Ctor()
      this.ctx = ctx
      this.master = ctx.createGain()
      this.musicBus = ctx.createGain()
      this.ambientBus = ctx.createGain()
      this.sfxBus = ctx.createGain()
      this.musicBus.connect(this.master)
      this.ambientBus.connect(this.master)
      this.sfxBus.connect(this.master)
      this.master.connect(ctx.destination)
      this.applyBusGains()
      return ctx
    } catch {
      this.ctx = null
      return null
    }
  }

  private applyBusGains() {
    const silent = this.silenced()
    const master = silent ? 0 : this.settings.master
    if (this.master) this.master.gain.value = master
    if (this.musicBus) this.musicBus.gain.value = this.settings.reducedAudio ? 0 : this.settings.music
    if (this.ambientBus) this.ambientBus.gain.value = this.settings.reducedAudio ? 0 : this.settings.ambient
    if (this.sfxBus) this.sfxBus.gain.value = this.settings.reducedAudio ? this.settings.sfx * 0.45 : this.settings.sfx
  }

  private async preload(ids: readonly string[]) {
    await Promise.all(ids.map((id) => this.loadClip(id)))
  }

  private async loadClip(id: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(id)
    if (cached) return cached
    const pending = this.loading.get(id)
    if (pending) return pending
    const clip = clipById(id)
    const ctx = this.ensureContext()
    if (!clip || !ctx) return null
    const task = this.fetchClip(clip, ctx)
    this.loading.set(id, task)
    const buffer = await task
    this.loading.delete(id)
    if (buffer) this.buffers.set(id, buffer)
    return buffer
  }

  private async fetchClip(clip: AudioClip, ctx: AudioContext): Promise<AudioBuffer | null> {
    const primary = pickAudioExtension({})
    const urls = [clipUrl(clip, primary), clipUrl(clip, fallbackExtension(primary))]
    for (const url of urls) {
      try {
        const response = await fetch(url)
        if (!response.ok) continue
        const data = await response.arrayBuffer()
        return await ctx.decodeAudioData(data.slice(0))
      } catch {
        continue
      }
    }
    return null
  }

  private playEvent(event: string, payload: AudioEmitPayload) {
    if (this.silenced()) return
    const clips = clipsForEvent(event)
    if (clips.length === 0) return
    if (event.startsWith("footstep:")) {
      const clip = clips[this.footstepCursor % clips.length]!
      this.footstepCursor += 1
      void this.playClip(clip, payload)
      return
    }
    if (event === "combat:bow" || event === "combat:hit" || event === "combat:spell") {
      const clip = clips[this.footstepCursor % clips.length]!
      this.footstepCursor += 1
      if (event === "combat:bow") {
        void this.playClip(clips[0]!, payload)
        window.setTimeout(() => void this.playClip(clips[1] ?? clips[0]!, payload), 70)
        return
      }
      void this.playClip(clip, payload)
      return
    }
    for (const clip of clips) void this.playClip(clip, payload)
  }

  private async playClip(clip: AudioClip, payload: AudioEmitPayload) {
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxBus) return
    const buffer = await this.loadClip(clip.id)
    if (!buffer || this.silenced()) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gain = ctx.createGain()
    gain.gain.value = clip.gain * (payload.gain ?? 1)
    source.connect(gain)
    if (payload.position) {
      const panner = ctx.createPanner()
      panner.panningModel = "HRTF"
      panner.distanceModel = "inverse"
      panner.refDistance = 1.4
      panner.maxDistance = POSITIONAL_MAX_DISTANCE
      panner.rolloffFactor = 1.15
      const [x, y, z] = asXyz(payload.position)
      if (panner.positionX) {
        panner.positionX.value = x
        panner.positionY.value = y
        panner.positionZ.value = z
      } else {
        panner.setPosition(x, y, z)
      }
      gain.connect(panner)
      panner.connect(this.sfxBus)
    } else {
      gain.connect(this.sfxBus)
    }
    try {
      source.start()
    } catch {
      /* already started or context closed */
    }
  }

  private async syncBeds() {
    if (this.silenced() || this.settings.reducedAudio) {
      this.stopBeds()
      this.emitSnapshot()
      return
    }
    const musicId = musicClipFor(this.locationId, this.mood)
    await this.crossfadeMusic(musicId)
    const wanted = new Set(locationAudio(this.locationId).ambient)
    for (const [id, voice] of this.ambientVoices) {
      if (!wanted.has(id)) this.stopVoice(voice, this.ambientVoices, id)
    }
    for (const id of wanted) {
      if (!this.ambientVoices.has(id)) await this.startLoop(id, "ambient")
    }
    this.emitSnapshot()
  }

  private async crossfadeMusic(clipId: string) {
    if (this.musicVoice?.clipId === clipId) return
    const ctx = this.ensureContext()
    if (!ctx || !this.musicBus) return
    const buffer = await this.loadClip(clipId)
    const clip = clipById(clipId)
    if (!buffer || !clip) return
    const fade = this.crossfadeSeconds()
    const now = ctx.currentTime
    if (this.musicVoice) {
      this.fadeOutVoice(this.musicVoice, fade)
      this.fadingMusic = this.musicVoice
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(clip.gain, now + fade)
    source.connect(gain)
    gain.connect(this.musicBus)
    try {
      source.start()
    } catch {
      return
    }
    this.musicVoice = { clipId, source, gain }
  }

  private async startLoop(clipId: string, bus: "ambient") {
    const ctx = this.ensureContext()
    const dest = bus === "ambient" ? this.ambientBus : this.musicBus
    if (!ctx || !dest) return
    const buffer = await this.loadClip(clipId)
    const clip = clipById(clipId)
    if (!buffer || !clip) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ctx.createGain()
    const now = ctx.currentTime
    const fade = this.crossfadeSeconds()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(clip.gain, now + fade)
    source.connect(gain)
    gain.connect(dest)
    try {
      source.start()
    } catch {
      return
    }
    this.ambientVoices.set(clipId, { clipId, source, gain })
  }

  private fadeOutVoice(voice: LoopVoice, fade: number) {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime
    try {
      voice.gain.gain.cancelScheduledValues(now)
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, now)
      voice.gain.gain.linearRampToValueAtTime(0.0001, now + fade)
      voice.source.stop(now + fade + 0.05)
    } catch {
      try {
        voice.source.stop()
      } catch {
        /* already stopped */
      }
    }
  }

  private stopVoice(voice: LoopVoice, map: Map<string, LoopVoice>, id: string) {
    this.fadeOutVoice(voice, this.crossfadeSeconds())
    map.delete(id)
  }

  private stopBeds() {
    if (this.musicVoice) {
      this.fadeOutVoice(this.musicVoice, this.crossfadeSeconds())
      this.musicVoice = null
    }
    if (this.fadingMusic) {
      this.fadeOutVoice(this.fadingMusic, 0.05)
      this.fadingMusic = null
    }
    for (const voice of this.ambientVoices.values()) this.fadeOutVoice(voice, this.crossfadeSeconds())
    this.ambientVoices.clear()
  }
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

let shared: AudioDirector | null = null

export function getAudioDirector(): AudioDirector {
  if (!shared) shared = new AudioDirector()
  return shared
}

export function resetAudioDirectorForTests(): void {
  shared?.dispose()
  shared = null
}
