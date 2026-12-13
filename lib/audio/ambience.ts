export type AmbienceScene = "off" | "hearth" | "rain" | "forest" | "cavern"

export interface AmbienceRecipe {
  id: Exclude<AmbienceScene, "off">
  label: string
  filterType: BiquadFilterType
  filterFrequency: number
  filterQ: number
  lfoFrequency: number
  lfoDepth: number
  peakGain: number
  noiseColor: "white" | "brown"
}

export interface AmbiencePreference {
  scene: AmbienceScene
  volume: number
}

export interface AmbienceSnapshot {
  scene: AmbienceScene
  volume: number
  playing: boolean
}

export const AMBIENCE_PREFS_KEY = "eldoria_ambience"
export const AMBIENCE_RAMP_SECONDS = 0.12

export const DEFAULT_AMBIENCE_PREFERENCE: AmbiencePreference = { scene: "off", volume: 40 }

export const AMBIENCE_RECIPES: Record<Exclude<AmbienceScene, "off">, AmbienceRecipe> = {
  hearth: {
    id: "hearth",
    label: "Tavern Hearth",
    filterType: "lowpass",
    filterFrequency: 280,
    filterQ: 0.7,
    lfoFrequency: 0.08,
    lfoDepth: 40,
    peakGain: 0.04,
    noiseColor: "brown",
  },
  rain: {
    id: "rain",
    label: "Gentle Rain",
    filterType: "bandpass",
    filterFrequency: 1200,
    filterQ: 0.4,
    lfoFrequency: 0.15,
    lfoDepth: 80,
    peakGain: 0.035,
    noiseColor: "white",
  },
  forest: {
    id: "forest",
    label: "Ancient Forest Wind",
    filterType: "lowpass",
    filterFrequency: 600,
    filterQ: 0.5,
    lfoFrequency: 0.05,
    lfoDepth: 120,
    peakGain: 0.04,
    noiseColor: "brown",
  },
  cavern: {
    id: "cavern",
    label: "Deep Cavern",
    filterType: "lowpass",
    filterFrequency: 140,
    filterQ: 0.9,
    lfoFrequency: 0.03,
    lfoDepth: 20,
    peakGain: 0.045,
    noiseColor: "brown",
  },
}

const SCENES = new Set<AmbienceScene>(["off", "hearth", "rain", "forest", "cavern"])

export function parseAmbiencePreference(raw: string | null): AmbiencePreference {
  if (!raw) return { ...DEFAULT_AMBIENCE_PREFERENCE }
  try {
    const parsed = JSON.parse(raw) as Partial<AmbiencePreference>
    const scene = SCENES.has(parsed.scene as AmbienceScene)
      ? (parsed.scene as AmbienceScene)
      : DEFAULT_AMBIENCE_PREFERENCE.scene
    const volume = clampVolume(parsed.volume)
    return { scene, volume }
  } catch {
    return { ...DEFAULT_AMBIENCE_PREFERENCE }
  }
}

export function loadAmbiencePreference(storage: { getItem(key: string): string | null } | null): AmbiencePreference {
  try {
    return parseAmbiencePreference(storage ? storage.getItem(AMBIENCE_PREFS_KEY) : null)
  } catch {
    return { ...DEFAULT_AMBIENCE_PREFERENCE }
  }
}

export function saveAmbiencePreference(
  storage: { setItem(key: string, value: string): void } | null,
  pref: AmbiencePreference,
): void {
  if (!storage) return
  try {
    const next = parseAmbiencePreference(JSON.stringify(pref))
    storage.setItem(AMBIENCE_PREFS_KEY, JSON.stringify({ scene: next.scene, volume: next.volume }))
  } catch {
    /* private mode */
  }
}

function clampVolume(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number)) return DEFAULT_AMBIENCE_PREFERENCE.volume
  return Math.min(100, Math.max(0, Math.round(number)))
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function fillNoiseChannel(data: Float32Array, color: "white" | "brown", seed = 1): void {
  const rand = mulberry32(seed)
  let brown = 0
  for (let i = 0; i < data.length; i++) {
    const white = rand() * 2 - 1
    if (color === "white") {
      data[i] = white * 0.4
    } else {
      brown = Math.max(-1, Math.min(1, brown + white * 0.02))
      data[i] = brown * 0.6
    }
  }
}

type Listener = (snap: AmbienceSnapshot) => void

let ctx: AudioContext | null = null
let master: GainNode | null = null
let source: AudioBufferSourceNode | null = null
let filter: BiquadFilterNode | null = null
let lfo: OscillatorNode | null = null
let lfoGain: GainNode | null = null
let scene: AmbienceScene = "off"
let volume = DEFAULT_AMBIENCE_PREFERENCE.volume
let playing = false
let hosts = 0
let generation = 0
let visibilityBound = false
const listeners = new Set<Listener>()

export function ambienceSnapshot(): AmbienceSnapshot {
  return { scene, volume, playing }
}

function emit(): void {
  const snap = ambienceSnapshot()
  for (const listener of listeners) listener(snap)
}

export function subscribeAmbience(listener: Listener): () => void {
  listeners.add(listener)
  listener(ambienceSnapshot())
  return () => listeners.delete(listener)
}

export function hydrateAmbiencePreference(pref: AmbiencePreference): void {
  const next = parseAmbiencePreference(JSON.stringify({ scene: pref.scene, volume: pref.volume }))
  volume = next.volume
  if (playing) {
    rampMaster(audibleGain())
    emit()
    return
  }
  scene = next.scene
  emit()
}

function audibleGain(): number {
  if (scene === "off" || !playing) return 0
  return AMBIENCE_RECIPES[scene].peakGain * (volume / 100)
}

function audioCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null
  const webkit = (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return window.AudioContext ?? webkit ?? null
}

function rampMaster(to: number): void {
  if (!ctx || !master) return
  const now = ctx.currentTime
  const current = master.gain.value
  master.gain.cancelScheduledValues(now)
  master.gain.setValueAtTime(current, now)
  master.gain.linearRampToValueAtTime(Math.max(0, to), now + AMBIENCE_RAMP_SECONDS)
}

function stopNodes(): void {
  try {
    source?.stop()
  } catch {
    /* already stopped */
  }
  try {
    lfo?.stop()
  } catch {
    /* already stopped */
  }
  source?.disconnect()
  filter?.disconnect()
  lfo?.disconnect()
  lfoGain?.disconnect()
  source = null
  filter = null
  lfo = null
  lfoGain = null
}

function ensureContext(): AudioContext | null {
  const Ctor = audioCtor()
  if (!Ctor) return null
  try {
    if (!ctx || ctx.state === "closed") {
      ctx = new Ctor()
      master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {})
    return ctx
  } catch {
    ctx = null
    master = null
    return null
  }
}

function buildGraph(next: Exclude<AmbienceScene, "off">): void {
  if (!ctx || !master) return
  stopNodes()
  const recipe = AMBIENCE_RECIPES[next]
  const audio = ctx
  const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
  fillNoiseChannel(buffer.getChannelData(0), recipe.noiseColor, 1)
  source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = true
  filter = audio.createBiquadFilter()
  filter.type = recipe.filterType
  filter.frequency.value = recipe.filterFrequency
  filter.Q.value = recipe.filterQ
  lfo = audio.createOscillator()
  lfo.frequency.value = recipe.lfoFrequency
  lfoGain = audio.createGain()
  lfoGain.gain.value = recipe.lfoDepth
  lfo.connect(lfoGain)
  lfoGain.connect(filter.frequency)
  source.connect(filter)
  filter.connect(master)
  source.start()
  lfo.start()
}

function onVisibility(): void {
  if (typeof document === "undefined") return
  if (document.visibilityState === "hidden") pauseAmbience()
}

function bindVisibility(): void {
  if (visibilityBound || typeof document === "undefined") return
  document.addEventListener("visibilitychange", onVisibility)
  visibilityBound = true
}

function unbindVisibility(): void {
  if (!visibilityBound || typeof document === "undefined") return
  document.removeEventListener("visibilitychange", onVisibility)
  visibilityBound = false
}

export function startAmbience(next: Exclude<AmbienceScene, "off">): "playing" | "unavailable" {
  generation += 1
  const audio = ensureContext()
  if (!audio || !master) return "unavailable"
  try {
    const now = audio.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0, now)
    scene = next
    playing = true
    buildGraph(next)
    rampMaster(audibleGain())
    bindVisibility()
    emit()
    return "playing"
  } catch {
    playing = false
    emit()
    return "unavailable"
  }
}

export function pauseAmbience(): void {
  const token = ++generation
  playing = false
  rampMaster(0)
  emit()
  if (typeof window === "undefined") {
    stopNodes()
    return
  }
  window.setTimeout(() => {
    if (token !== generation) return
    stopNodes()
  }, AMBIENCE_RAMP_SECONDS * 1000 + 20)
}

export function setAmbienceVolume(next: number): void {
  volume = clampVolume(next)
  if (playing) rampMaster(audibleGain())
  emit()
}

export function disposeAmbience(): void {
  generation += 1
  playing = false
  stopNodes()
  unbindVisibility()
  try {
    void ctx?.close()
  } catch {
    /* already closed */
  }
  ctx = null
  master = null
  emit()
}

export function retainAmbienceHost(): () => void {
  hosts += 1
  return () => {
    hosts -= 1
    if (hosts <= 0) {
      hosts = 0
      disposeAmbience()
    }
  }
}