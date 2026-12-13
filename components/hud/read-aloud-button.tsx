"use client"

import { useEffect, useState } from "react"
import {
  isBrowserTtsSupported,
  sanitizeNarrationForSpeech,
  speakNarration,
  stopNarrationTurn,
} from "@/lib/audio/browser-tts"

export function ReadAloudButton({ text, turnId }: { text: string; turnId: string }) {
  const [supported, setSupported] = useState(false)
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    setSupported(isBrowserTtsSupported())
    return () => {
      stopNarrationTurn(turnId)
    }
  }, [turnId])

  if (!supported) return null
  if (!sanitizeNarrationForSpeech(text)) return null

  return (
    <button
      type="button"
      className="inline-flex min-h-[44px] max-w-full items-center rounded-md border border-primary/30 px-3 text-base touch-manipulation"
      aria-pressed={speaking}
      onClick={() => {
        if (speaking) {
          setSpeaking(false)
          stopNarrationTurn(turnId)
          return
        }
        const ok = speakNarration(text, {
          turnId,
          onStart: () => setSpeaking(true),
          onEnd: () => setSpeaking(false),
          onError: () => setSpeaking(false),
        })
        if (ok) setSpeaking(true)
      }}
    >
      {speaking ? "Stop reading" : "Read aloud"}
    </button>
  )
}