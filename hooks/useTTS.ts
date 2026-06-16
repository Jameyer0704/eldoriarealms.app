"use client"

import { useState, useRef, useCallback } from "react"

interface UseTTSOptions {
  voice?: "eve" | "ara" | "rex" | "sal" | "leo" // xAI voices
  speed?: number
  enabled?: boolean
}

export function useTTS(options: UseTTSOptions = {}) {
  const { voice = "rex", speed = 1.0, enabled = true } = options
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const speak = useCallback(async (text: string) => {
    if (!enabled || !text.trim()) return

    // Stop any current playback
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    // Abort any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    setIsLoading(true)
    setError(null)
    abortControllerRef.current = new AbortController()

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice, speed }),
        signal: abortControllerRef.current.signal,
      })

      if (!response.ok) {
        let message = "TTS generation failed"
        try {
          const data = await response.json()
          if (data?.error) message = data.error
        } catch {
          // Non-JSON error body — keep the generic message.
        }
        throw new Error(message)
      }

      const audioBlob = await response.blob()
      const audioUrl = URL.createObjectURL(audioBlob)
      
      const audio = new Audio(audioUrl)
      audioRef.current = audio

      audio.onplay = () => setIsPlaying(true)
      audio.onended = () => {
        setIsPlaying(false)
        URL.revokeObjectURL(audioUrl)
      }
      audio.onerror = () => {
        setError("Audio playback failed")
        setIsPlaying(false)
      }

      await audio.play()
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setError(err.message)
        console.error("[TTS] Error:", err)
      }
    } finally {
      setIsLoading(false)
    }
  }, [enabled, voice, speed])

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    setIsPlaying(false)
    setIsLoading(false)
  }, [])

  const toggle = useCallback((text: string) => {
    if (isPlaying) {
      stop()
    } else {
      speak(text)
    }
  }, [isPlaying, speak, stop])

  return {
    speak,
    stop,
    toggle,
    isPlaying,
    isLoading,
    error,
  }
}
