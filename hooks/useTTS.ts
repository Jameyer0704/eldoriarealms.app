"use client"

import { useState, useRef, useCallback, useEffect } from "react"

interface UseTTSOptions {
  speed?: number
  enabled?: boolean
}

function pickNarrationVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null

  const english = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"))
  const pool = english.length ? english : voices

  const preferredNames = [
    "samantha",
    "karen",
    "victoria",
    "moira",
    "fiona",
    "google uk english female",
    "microsoft zira",
    "jenny",
    "aria",
  ]

  for (const hint of preferredNames) {
    const match = pool.find((v) => v.name.toLowerCase().includes(hint))
    if (match) return match
  }

  const femaleish = pool.find((v) => /female|woman|girl|zira|samantha/i.test(v.name))
  return femaleish ?? pool[0] ?? null
}

/**
 * In-browser narration (Web Speech API). No xAI/OpenRouter billing — free for the player.
 */
export function useTTS(options: UseTTSOptions = {}) {
  const { speed = 1.0, enabled = true } = options
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return
    const refresh = () => {
      voiceRef.current = pickNarrationVoice()
    }
    refresh()
    window.speechSynthesis.addEventListener("voiceschanged", refresh)
    return () => window.speechSynthesis.removeEventListener("voiceschanged", refresh)
  }, [])

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    utteranceRef.current = null
    setIsPlaying(false)
    setIsLoading(false)
  }, [])

  const speak = useCallback(
    async (text: string) => {
      if (!enabled || !text.trim()) return
      if (typeof window === "undefined" || !window.speechSynthesis) {
        setError("Voice is not supported in this browser.")
        return
      }

      stop()
      setIsLoading(true)
      setError(null)

      const voice = voiceRef.current ?? pickNarrationVoice()
      voiceRef.current = voice

      const utterance = new SpeechSynthesisUtterance(text)
      utteranceRef.current = utterance
      if (voice) utterance.voice = voice
      utterance.lang = voice?.lang || "en-US"
      utterance.rate = Math.max(0.75, Math.min(1.25, speed))

      utterance.onstart = () => {
        setIsPlaying(true)
        setIsLoading(false)
      }
      utterance.onend = () => {
        setIsPlaying(false)
        utteranceRef.current = null
      }
      utterance.onerror = (event) => {
        const reason = event?.error
        if (reason === "interrupted" || reason === "canceled") {
          setIsPlaying(false)
          setIsLoading(false)
          return
        }
        setError("Could not play narration audio.")
        setIsPlaying(false)
        setIsLoading(false)
      }

      window.speechSynthesis.speak(utterance)
      setIsLoading(false)
    },
    [enabled, speed, stop],
  )

  const toggle = useCallback(
    (text: string) => {
      if (isPlaying) stop()
      else void speak(text)
    },
    [isPlaying, speak, stop],
  )

  return {
    speak,
    stop,
    toggle,
    isPlaying,
    isLoading,
    error,
  }
}