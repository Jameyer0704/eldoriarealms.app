import { decodeNarrationMessage } from "@/lib/game/dm-choices"

export interface NarrationSpeechCallbacks {
  onStart?: () => void
  onEnd?: () => void
  onError?: () => void
}

export interface SpeakNarrationOptions extends NarrationSpeechCallbacks {
  turnId?: string
}

let activeUtterance: SpeechSynthesisUtterance | null = null
let activeTurnId: string | null = null
let activeCallbacks: NarrationSpeechCallbacks | null = null
let keepAlive: ReturnType<typeof setInterval> | null = null

export function isBrowserTtsSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance === "function"
  )
}

export function activeNarrationTurnId(): string | null {
  return activeTurnId
}

export function sanitizeNarrationForSpeech(text: string): string {
  if (typeof text !== "string") return ""
  const narration = decodeNarrationMessage(text).narration
  return narration
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]*)\]/g, " ")
    .replace(/🎲/g, " ")
    .replace(/\b\d*d\d+(?:\s*[+-]\s*\d+)?\b/gi, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function clearKeepAlive() {
  if (keepAlive != null) {
    clearInterval(keepAlive)
    keepAlive = null
  }
}

function settle(kind: "end" | "error") {
  const callbacks = activeCallbacks
  clearKeepAlive()
  activeUtterance = null
  activeTurnId = null
  activeCallbacks = null
  if (kind === "end") callbacks?.onEnd?.()
  else callbacks?.onError?.()
}

export function stopNarration(): void {
  const hadUtterance = activeUtterance != null
  settle("end")
  if (!hadUtterance || typeof window === "undefined" || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
}

export function stopNarrationTurn(turnId: string): void {
  if (activeTurnId !== turnId) return
  stopNarration()
}

export function speakNarration(text: string, options?: SpeakNarrationOptions): boolean {
  if (!isBrowserTtsSupported()) return false
  const spoken = sanitizeNarrationForSpeech(text)
  if (!spoken) return false
  const synth = window.speechSynthesis
  if (activeUtterance) {
    settle("end")
    synth.cancel()
  }
  if (synth.paused) synth.resume()

  const utterance = new SpeechSynthesisUtterance(spoken)
  utterance.lang = "en-US"
  utterance.rate = 1
  activeUtterance = utterance
  activeTurnId = options?.turnId ?? null
  activeCallbacks = options ?? null

  utterance.onstart = () => {
    if (activeUtterance !== utterance) return
    options?.onStart?.()
  }
  utterance.onend = () => {
    if (activeUtterance !== utterance) return
    settle("end")
  }
  utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
    if (activeUtterance !== utterance) return
    const reason = event?.error
    if (reason === "interrupted" || reason === "canceled") {
      settle("end")
      return
    }
    settle("error")
  }

  window.speechSynthesis.speak(utterance)
  keepAlive = setInterval(() => {
    if (typeof window === "undefined" || !window.speechSynthesis?.speaking) {
      clearKeepAlive()
      return
    }
    window.speechSynthesis.pause()
    window.speechSynthesis.resume()
  }, 10_000)
  return true
}