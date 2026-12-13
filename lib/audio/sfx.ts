export type SfxKind = "dice" | "level_up" | "bookmark" | "milestone"

export interface ToneStep {
  freq: number
  start: number
  dur: number
  type: OscillatorType
  gain: number
}

const RECIPES: Record<SfxKind, readonly ToneStep[]> = {
  dice: [
    { freq: 523.25, start: 0, dur: 0.07, type: "sine", gain: 0.04 },
    { freq: 659.25, start: 0.06, dur: 0.09, type: "sine", gain: 0.035 },
  ],
  level_up: [
    { freq: 523.25, start: 0, dur: 0.08, type: "triangle", gain: 0.045 },
    { freq: 659.25, start: 0.08, dur: 0.08, type: "triangle", gain: 0.04 },
    { freq: 783.99, start: 0.16, dur: 0.14, type: "sine", gain: 0.035 },
  ],
  bookmark: [
    { freq: 698.46, start: 0, dur: 0.06, type: "sine", gain: 0.03 },
    { freq: 880, start: 0.05, dur: 0.1, type: "sine", gain: 0.025 },
  ],
  milestone: [
    { freq: 587.33, start: 0, dur: 0.07, type: "sine", gain: 0.035 },
    { freq: 880, start: 0.08, dur: 0.12, type: "triangle", gain: 0.03 },
  ],
}

let ctx: AudioContext | null = null

export function sfxRecipe(kind: SfxKind): readonly ToneStep[] {
  return RECIPES[kind]
}

function audioCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null
  const webkit = (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return window.AudioContext ?? webkit ?? null
}

export function unlockSfx(): void {
  const Ctor = audioCtor()
  if (!Ctor) return
  try {
    if (!ctx) ctx = new Ctor()
    if (ctx.state === "suspended") void ctx.resume().catch(() => {})
  } catch {
    ctx = null
  }
}

export function playDiceSfx(enabled: boolean): "played" | "muted" | "unavailable" {
  return playSfx("dice", enabled)
}

export function playMilestoneSfx(enabled: boolean): "played" | "muted" | "unavailable" {
  return playSfx("milestone", enabled)
}

export function playSfx(kind: SfxKind, enabled: boolean): "played" | "muted" | "unavailable" {
  if (!enabled) return "muted"
  if (!ctx || ctx.state === "closed") return "unavailable"
  try {
    const now = ctx.currentTime
    for (const step of RECIPES[kind]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = step.type
      osc.frequency.value = step.freq
      gain.gain.setValueAtTime(0.0001, now + step.start)
      gain.gain.exponentialRampToValueAtTime(step.gain, now + step.start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + step.start + step.dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + step.start)
      osc.stop(now + step.start + step.dur + 0.02)
    }
    return "played"
  } catch {
    return "unavailable"
  }
}