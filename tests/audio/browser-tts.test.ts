import { afterEach, describe, expect, it, vi } from "vitest"
import {
  activeNarrationTurnId,
  isBrowserTtsSupported,
  sanitizeNarrationForSpeech,
  speakNarration,
  stopNarration,
  stopNarrationTurn,
} from "@/lib/audio/browser-tts"

class FakeUtterance {
  text: string
  lang = ""
  rate = 1
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: ((event: { error?: string; utterance?: FakeUtterance }) => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

function installSpeech() {
  const spoken: string[] = []
  let current: FakeUtterance | null = null
  const synth = {
    speaking: false,
    paused: false,
    pause: vi.fn(),
    resume: vi.fn(),
    cancel: vi.fn(() => {
      const utterance = current
      current = null
      synth.speaking = false
      utterance?.onerror?.({ error: "interrupted", utterance })
    }),
    speak: vi.fn((utterance: FakeUtterance) => {
      current = utterance
      synth.speaking = true
      spoken.push(utterance.text)
      utterance.onstart?.()
    }),
  }
  vi.stubGlobal("window", { speechSynthesis: synth, SpeechSynthesisUtterance: FakeUtterance })
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance)
  return { spoken, synth }
}

afterEach(() => {
  stopNarration()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("browser tts", () => {
  it("is unsupported when window is missing", () => {
    expect(isBrowserTtsSupported()).toBe(false)
    expect(speakNarration("Hello")).toBe(false)
  })

  it("strips markdown, brackets, dice marks, and choice payloads", () => {
    const raw = '**Watch** the *stairs*. A note [hidden] remains.\nRoll 🎲 1d20+4 to pass.\n__choices__:["Leap"]'
    expect(sanitizeNarrationForSpeech(raw)).toBe("Watch the stairs. A note remains. Roll to pass.")
    expect(sanitizeNarrationForSpeech("```\nhidden\n``` Keep this.")).toBe("Keep this.")
    expect(sanitizeNarrationForSpeech("See [the gate](https://example.test) ahead.")).toBe(
      "See the gate ahead.",
    )
    expect(sanitizeNarrationForSpeech("   ")).toBe("")
  })

  it("speaks sanitized text and stops on a second call for that turn", () => {
    const { spoken, synth } = installSpeech()
    const events: string[] = []
    expect(
      speakNarration("**Hello** there", {
        turnId: "turn-a",
        onStart: () => events.push("start"),
        onEnd: () => events.push("end"),
        onError: () => events.push("error"),
      }),
    ).toBe(true)
    expect(spoken).toEqual(["Hello there"])
    expect(events).toEqual(["start"])
    expect(activeNarrationTurnId()).toBe("turn-a")
    stopNarrationTurn("turn-b")
    expect(synth.cancel).not.toHaveBeenCalled()
    stopNarrationTurn("turn-a")
    expect(synth.cancel).toHaveBeenCalledOnce()
    expect(events).toEqual(["start", "end"])
    expect(activeNarrationTurnId()).toBeNull()
  })

  it("lets a new turn replace the previous one", () => {
    installSpeech()
    const first: string[] = []
    const second: string[] = []
    speakNarration("First line", { turnId: "a", onEnd: () => first.push("end") })
    speakNarration("Second line", { turnId: "b", onStart: () => second.push("start") })
    expect(first).toEqual(["end"])
    expect(second).toEqual(["start"])
    expect(activeNarrationTurnId()).toBe("b")
  })

  it("treats a real speech error as onError and keeps the iPhone resume interval", () => {
    vi.useFakeTimers()
    const { synth } = installSpeech()
    const events: string[] = []
    speakNarration("A long page", {
      turnId: "long",
      onError: () => events.push("error"),
      onEnd: () => events.push("end"),
    })
    vi.advanceTimersByTime(10000)
    expect(synth.pause).toHaveBeenCalled()
    expect(synth.resume).toHaveBeenCalled()
    const utterance = synth.speak.mock.calls[0][0] as FakeUtterance
    utterance.onerror?.({ error: "synthesis-failed", utterance })
    expect(events).toEqual(["error"])
    expect(activeNarrationTurnId()).toBeNull()
  })

  it("does not speak empty text and does not cancel the active turn", () => {
    const { synth } = installSpeech()
    speakNarration("Stay", { turnId: "stay" })
    expect(speakNarration("   ", { turnId: "empty" })).toBe(false)
    expect(activeNarrationTurnId()).toBe("stay")
    expect(synth.cancel).not.toHaveBeenCalled()
  })
})