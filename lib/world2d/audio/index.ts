import type { ParsedAmbientSource } from "@/lib/world2d/ambient/objects"
import {
  AMBIENT_LOOP_NAMES,
  SFX_NAMES,
  audioFileStem,
  prefersM4a,
  resolveAmbientName,
  resolveSfxName,
  world2dAudioTracksPresent,
  type AmbientLoopName,
  type WorldAudioName,
} from "@/lib/world2d/audio/catalog"
import { clamp01, distanceFalloff, mixAmbientVolume, radiusTilesToPx } from "@/lib/world2d/audio/falloff"
import {
  AUDIO_MUTE_EVENT,
  browserMuteStorage,
  nextMutePreferenceOnToggle,
  playbackMuted,
  readMutedPreference,
  writeMutedPreference,
} from "@/lib/world2d/audio/mute"
import {
  getAudioHandle,
  registerAudioHandle,
  unregisterAudioHandle,
  type World2dAudioHandle,
} from "@/lib/world2d/audio/registry"
import { LOGICAL_TILE_PX, MIN_UI_TAP_TARGET_CSS_PX } from "@/lib/world2d/constants"

export type { World2dAudioHandle }

type LoopVoice = {
  name: AmbientLoopName
  source: AudioBufferSourceNode | null
  gain: GainNode
  baseVol: number
  positionalVol: number
}

type SceneLike = {
  events?: { once?: (event: string, fn: () => void) => void; on?: (event: string, fn: () => void) => void }
  sys?: { game?: { canvas?: HTMLCanvasElement } }
  game?: { canvas?: HTMLCanvasElement }
}

const TOGGLE_ATTR = "data-world2d-audio-toggle"

let sharedUnlocked = false
let unlockInstalled = false
let gestureActive = false
let unlockedBeforeGesture = false

/**
 * Contract: `createAudio(scene) -> { sfx(name), setAmbient(name, vol), mute(bool) }`
 * Starts muted until the first tap/key, then follows the persisted mute preference.
 */
export function createAudio(scene: unknown): World2dAudioHandle {
  const sceneObj = (scene && typeof scene === "object" ? scene : {}) as SceneLike & object
  const existing = getAudioHandle(sceneObj)
  if (existing) return existing

  const handle = new SceneAudio(sceneObj)
  registerAudioHandle(sceneObj, handle)
  handle.start()
  return handle
}

export function unlockWorld2dAudio(): void {
  sharedUnlocked = true
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event("eldoria-world2d-audio-unlock"))
}

/** Record whether audio was already unlocked before this tap/key. */
export function noteWorld2dAudioGestureStart(): void {
  if (gestureActive) return
  unlockedBeforeGesture = sharedUnlocked
  gestureActive = true
}

export function world2dAudioUnlockedBeforeGesture(): boolean {
  return gestureActive ? unlockedBeforeGesture : sharedUnlocked
}

export function endWorld2dAudioGesture(): void {
  gestureActive = false
}

export function resetWorld2dAudioRuntimeForTests(): void {
  sharedUnlocked = false
  gestureActive = false
  unlockedBeforeGesture = false
}

class SceneAudio implements World2dAudioHandle {
  private readonly scene: SceneLike & object
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private readonly buffers = new Map<WorldAudioName, AudioBuffer>()
  private readonly loops = new Map<AmbientLoopName, LoopVoice>()
  private sources: ParsedAmbientSource[] = []
  private listener = { x: 0, y: 0 }
  private forcedMute = false
  private hidden = false
  private destroyed = false
  private loadPromise: Promise<void> | null = null
  private toggleEl: HTMLButtonElement | null = null
  private readonly onVisibility = () => this.syncHidden()
  private readonly onUnlock = () => this.onFirstGesture()
  private readonly onMuteEvent = () => this.applyMute()

  constructor(scene: SceneLike & object) {
    this.scene = scene
  }

  start(): void {
    installUnlockListeners()
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.onVisibility)
      this.syncHidden()
    }
    if (typeof window !== "undefined") {
      window.addEventListener("eldoria-world2d-audio-unlock", this.onUnlock)
      window.addEventListener(AUDIO_MUTE_EVENT, this.onMuteEvent)
    }
    this.scene.events?.once?.("shutdown", () => this.destroy())
    this.scene.events?.once?.("destroy", () => this.destroy())
    this.mountToggle()
    void this.ensureLoaded()
    this.applyMute()
  }

  sfx(name: string): void {
    const resolved = resolveSfxName(name)
    if (!resolved || this.isSilent()) return
    void this.ensureLoaded().then(() => {
      if (this.destroyed || this.isSilent()) return
      const buffer = this.buffers.get(resolved)
      const ctx = this.ctx
      const master = this.master
      if (!buffer || !ctx || !master) return
      const src = ctx.createBufferSource()
      src.buffer = buffer
      const gain = ctx.createGain()
      gain.gain.value = 0.7
      src.connect(gain)
      gain.connect(master)
      try {
        src.start()
      } catch {
        // iOS can reject start() if the context is not yet running.
      }
    })
  }

  setAmbient(name: string, vol: number): void {
    const resolved = resolveAmbientName(name)
    if (!resolved) return
    const voice = this.ensureLoop(resolved)
    voice.baseVol = clamp01(vol)
    this.refreshLoopGains()
    if (voice.baseVol > 0) this.ensureLoopPlaying(voice)
  }

  mute(muted: boolean): void {
    this.forcedMute = muted
    writeMutedPreference(browserMuteStorage(), muted)
    this.applyMute()
    this.syncToggle()
    if (typeof window !== "undefined") window.dispatchEvent(new Event(AUDIO_MUTE_EVENT))
  }

  bindAmbientSources(sources: ParsedAmbientSource[]): void {
    this.sources = sources
    for (const source of sources) {
      const resolved = resolveAmbientName(source.sound)
      if (!resolved) continue
      const voice = this.ensureLoop(resolved)
      if (voice.baseVol <= 0) voice.baseVol = 0.65
      this.ensureLoopPlaying(voice)
    }
    this.refreshPositional()
  }

  setListener(x: number, y: number): void {
    this.listener = { x, y }
    this.refreshPositional()
  }

  unlock(): void {
    unlockWorld2dAudio()
    this.onFirstGesture()
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.onVisibility)
    if (typeof window !== "undefined") {
      window.removeEventListener("eldoria-world2d-audio-unlock", this.onUnlock)
      window.removeEventListener(AUDIO_MUTE_EVENT, this.onMuteEvent)
    }
    for (const voice of this.loops.values()) this.stopLoop(voice)
    this.toggleEl?.remove()
    this.toggleEl = null
    void this.ctx?.close().catch(() => undefined)
    this.ctx = null
    this.master = null
    unregisterAudioHandle(this.scene)
  }

  private onFirstGesture(): void {
    sharedUnlocked = true
    this.resumeContextSync()
    this.applyMute()
    this.syncToggle()
    for (const voice of this.loops.values()) {
      if (voice.baseVol > 0 || voice.positionalVol > 0) this.ensureLoopPlaying(voice)
    }
  }

  private isSilent(): boolean {
    return (
      this.destroyed ||
      this.hidden ||
      playbackMuted({
        unlocked: sharedUnlocked,
        preference: readMutedPreference(browserMuteStorage()),
        forcedMute: this.forcedMute,
      })
    )
  }

  private applyMute(): void {
    if (!this.master || !this.ctx) return
    const silent = this.isSilent()
    this.master.gain.setTargetAtTime(silent ? 0 : 1, this.ctx.currentTime, 0.02)
    if (silent) {
      for (const voice of this.loops.values()) this.stopLoop(voice)
    } else {
      for (const voice of this.loops.values()) {
        if (voice.baseVol > 0 || voice.positionalVol > 0) this.ensureLoopPlaying(voice)
      }
    }
  }

  private syncHidden(): void {
    this.hidden = typeof document !== "undefined" ? document.hidden : false
    if (this.hidden) {
      void this.ctx?.suspend().catch(() => undefined)
    } else if (sharedUnlocked) {
      this.resumeContextSync()
    }
    this.applyMute()
  }

  /** Resume and prime the context before any await so iOS keeps the user gesture. */
  private resumeContextSync(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    if (ctx.state === "suspended") {
      try {
        const resumed = ctx.resume()
        void Promise.resolve(resumed).catch(() => undefined)
      } catch {
        // iOS keeps the context locked until a gesture; the next tap retries.
      }
    }
    this.playSilentUnlockBuffer(ctx)
  }

  private playSilentUnlockBuffer(ctx: AudioContext): void {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050)
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.connect(ctx.destination)
      src.start(0)
    } catch {
      // Ignore unlock probe failures.
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx
    if (typeof window === "undefined") return null
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    this.ctx = new Ctor()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(this.ctx.destination)
    return this.ctx
  }

  private ensureLoaded(): Promise<void> {
    if (this.loadPromise) return this.loadPromise
    this.loadPromise = this.loadAll()
    return this.loadPromise
  }

  private async loadAll(): Promise<void> {
    if (!world2dAudioTracksPresent()) return
    const ctx = this.ensureContext()
    if (!ctx || typeof fetch === "undefined") return
    const names: WorldAudioName[] = [...AMBIENT_LOOP_NAMES, ...SFX_NAMES]
    await Promise.all(
      names.map(async (name) => {
        try {
          const buffer = await loadAudioBuffer(ctx, name)
          if (buffer) this.buffers.set(name, buffer)
        } catch {
          // Missing files stay silent rather than throwing into the scene.
        }
      }),
    )
  }

  private ensureLoop(name: AmbientLoopName): LoopVoice {
    const existing = this.loops.get(name)
    if (existing) return existing
    const ctx = this.ensureContext()
    const master = this.master
    const gain = ctx && master ? ctx.createGain() : ({ gain: { value: 0 } } as GainNode)
    if (ctx && master) {
      gain.gain.value = 0
      gain.connect(master)
    }
    const voice: LoopVoice = { name, source: null, gain, baseVol: 0, positionalVol: 0 }
    this.loops.set(name, voice)
    return voice
  }

  private ensureLoopPlaying(voice: LoopVoice): void {
    if (this.isSilent() || voice.source) return
    if (this.startLoopNow(voice)) return
    void this.ensureLoaded().then(() => {
      if (this.destroyed || this.isSilent() || voice.source) return
      this.startLoopNow(voice)
    })
  }

  private startLoopNow(voice: LoopVoice): boolean {
    if (this.isSilent() || voice.source) return true
    const ctx = this.ctx
    const buffer = this.buffers.get(voice.name)
    if (!ctx || !buffer) return false
    try {
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      src.connect(voice.gain)
      src.start()
      voice.source = src
      this.refreshLoopGains()
      return true
    } catch {
      voice.source = null
      return false
    }
  }

  private stopLoop(voice: LoopVoice): void {
    if (!voice.source) return
    try {
      voice.source.stop()
    } catch {
      // Already stopped.
    }
    voice.source.disconnect()
    voice.source = null
  }

  private refreshPositional(): void {
    for (const voice of this.loops.values()) voice.positionalVol = 0
    for (const source of this.sources) {
      const resolved = resolveAmbientName(source.sound)
      if (!resolved) continue
      const voice = this.ensureLoop(resolved)
      const radius = radiusTilesToPx(source.radiusTiles, LOGICAL_TILE_PX)
      const dist = Math.hypot(this.listener.x - source.x, this.listener.y - source.y)
      voice.positionalVol = Math.max(voice.positionalVol, distanceFalloff(dist, radius))
    }
    this.refreshLoopGains()
  }

  private refreshLoopGains(): void {
    for (const voice of this.loops.values()) {
      const positional = this.sources.some((source) => resolveAmbientName(source.sound) === voice.name)
      const vol = positional ? mixAmbientVolume(voice.baseVol || 0.65, voice.positionalVol) : voice.baseVol
      if (voice.gain.gain) voice.gain.gain.value = vol
    }
  }

  private mountToggle(): void {
    if (typeof document === "undefined") return
    if (document.querySelector(`[${TOGGLE_ATTR}]`)) return
    const canvas = this.scene.sys?.game?.canvas ?? this.scene.game?.canvas
    const parent = canvas?.parentElement ?? document.body
    const button = document.createElement("button")
    button.type = "button"
    button.setAttribute(TOGGLE_ATTR, "1")
    button.setAttribute("aria-label", "Mute world audio")
    button.style.position = "absolute"
    button.style.top = "8px"
    button.style.right = "8px"
    button.style.zIndex = "20"
    button.style.minWidth = `${MIN_UI_TAP_TARGET_CSS_PX}px`
    button.style.minHeight = `${MIN_UI_TAP_TARGET_CSS_PX}px`
    button.style.width = `${MIN_UI_TAP_TARGET_CSS_PX}px`
    button.style.height = `${MIN_UI_TAP_TARGET_CSS_PX}px`
    button.style.borderRadius = "10px"
    button.style.border = "1px solid rgba(255,231,184,0.45)"
    button.style.background = "rgba(18,14,12,0.72)"
    button.style.color = "#ffe7b8"
    button.style.fontSize = "18px"
    button.style.cursor = "pointer"
    if (parent !== document.body && getComputedStyle(parent).position === "static") {
      parent.style.position = "relative"
    }
    button.addEventListener("pointerdown", () => {
      noteWorld2dAudioGestureStart()
    })
    button.addEventListener("click", (event) => {
      event.preventDefault()
      event.stopPropagation()
      const preference = readMutedPreference(browserMuteStorage())
      const next = nextMutePreferenceOnToggle({
        unlockedBeforeGesture: world2dAudioUnlockedBeforeGesture(),
        preference,
      })
      this.unlock()
      endWorld2dAudioGesture()
      if (next.unlockOnly) {
        this.syncToggle()
        return
      }
      this.mute(next.muted)
    })
    parent.appendChild(button)
    this.toggleEl = button
    this.syncToggle()
  }

  private syncToggle(): void {
    if (!this.toggleEl) return
    const muted = playbackMuted({
      unlocked: sharedUnlocked,
      preference: readMutedPreference(browserMuteStorage()),
      forcedMute: this.forcedMute || !sharedUnlocked,
    })
    this.toggleEl.textContent = muted ? "🔇" : "🔊"
    this.toggleEl.setAttribute("aria-pressed", muted ? "true" : "false")
    this.toggleEl.setAttribute("aria-label", muted ? "Unmute world audio" : "Mute world audio")
  }
}

function installUnlockListeners(): void {
  if (unlockInstalled || typeof window === "undefined") return
  unlockInstalled = true
  const unlock = () => {
    noteWorld2dAudioGestureStart()
    unlockWorld2dAudio()
  }
  const endGesture = () => {
    setTimeout(() => endWorld2dAudioGesture(), 0)
  }
  window.addEventListener("pointerdown", unlock, { capture: true })
  window.addEventListener("touchend", unlock, { capture: true })
  window.addEventListener("keydown", unlock, { capture: true })
  window.addEventListener("pointerup", endGesture, { capture: true })
  window.addEventListener("keyup", endGesture, { capture: true })
}

async function loadAudioBuffer(ctx: AudioContext, name: WorldAudioName): Promise<AudioBuffer | null> {
  const stem = audioFileStem(name)
  const probe = typeof Audio !== "undefined" ? new Audio() : null
  const ogg = probe?.canPlayType("audio/ogg; codecs=vorbis") ?? ""
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : ""
  const urls = prefersM4a(ogg, ua) ? [`${stem}.m4a`, `${stem}.ogg`] : [`${stem}.ogg`, `${stem}.m4a`]
  for (const url of urls) {
    try {
      const res = await fetch(url)
      if (!res.ok) continue
      const data = await res.arrayBuffer()
      return await ctx.decodeAudioData(data.slice(0))
    } catch {
      // Try the alternate container.
    }
  }
  return null
}

export { getAudioHandle }
