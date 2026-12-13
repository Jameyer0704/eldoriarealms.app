"use client"

import { useCallback, useEffect, useState } from "react"
import {
  DEFAULT_READER_PREFERENCES,
  READER_PREFS_KEY,
  parseReaderPreferences,
  type ReaderFontSize,
  type ReaderLineComfort,
  type ReaderPreferences,
} from "@/lib/game/reader-preferences"

const listeners = new Set<(prefs: ReaderPreferences) => void>()

function persist(next: ReaderPreferences) {
  try {
    localStorage.setItem(READER_PREFS_KEY, JSON.stringify(next))
  } catch {
    /* private mode or full disk — keep in-memory value */
  }
  for (const listener of listeners) listener(next)
}

export function useReaderPreferences() {
  const [prefs, setPrefs] = useState<ReaderPreferences>(DEFAULT_READER_PREFERENCES)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setPrefs(parseReaderPreferences(localStorage.getItem(READER_PREFS_KEY)))
    setReady(true)
    const onChange = (next: ReaderPreferences) => setPrefs(next)
    listeners.add(onChange)
    const onStorage = (event: StorageEvent) => {
      if (event.key !== READER_PREFS_KEY) return
      setPrefs(parseReaderPreferences(event.newValue))
    }
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(onChange)
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  const setFontSize = useCallback(
    (fontSize: ReaderFontSize) => {
      if (!ready) return
      setPrefs((prev) => {
        const next = { ...prev, fontSize }
        persist(next)
        return next
      })
    },
    [ready],
  )

  const setLineComfort = useCallback(
    (lineComfort: ReaderLineComfort) => {
      if (!ready) return
      setPrefs((prev) => {
        const next = { ...prev, lineComfort }
        persist(next)
        return next
      })
    },
    [ready],
  )

  const setSfxEnabled = useCallback(
    (sfxEnabled: boolean) => {
      if (!ready) return
      setPrefs((prev) => {
        const next = { ...prev, sfxEnabled }
        persist(next)
        return next
      })
    },
    [ready],
  )

  return { prefs, ready, setFontSize, setLineComfort, setSfxEnabled }
}