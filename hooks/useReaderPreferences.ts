"use client"

import { useSyncExternalStore } from "react"
import {
  DEFAULT_READER_PREFERENCES,
  READER_PREFS_KEY,
  parseReaderPreferences,
  type ReaderFontSize,
  type ReaderLineComfort,
  type ReaderPreferences,
} from "@/lib/game/reader-preferences"

// The settings, transcript and each bookmark share one browser subscription.
// Publish from events, never from a React state updater during render.
const listeners = new Set<() => void>()
let current: ReaderPreferences | undefined

function publish(next: ReaderPreferences) {
  current = next
  for (const notify of listeners) notify()
}

function onStorage(event: StorageEvent) {
  if (event.key === READER_PREFS_KEY || event.key === null) {
    publish(parseReaderPreferences(event.newValue))
  }
}

function subscribe(notify: () => void) {
  if (listeners.size === 0) {
    try {
      current = parseReaderPreferences(localStorage.getItem(READER_PREFS_KEY))
    } catch {
      current ??= DEFAULT_READER_PREFERENCES
    }
    window.addEventListener("storage", onStorage)
  }
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
    if (!listeners.size) window.removeEventListener("storage", onStorage)
  }
}

function update(patch: Partial<ReaderPreferences>) {
  const next = { ...DEFAULT_READER_PREFERENCES, ...current, ...patch }
  try {
    localStorage.setItem(READER_PREFS_KEY, JSON.stringify(next))
  } catch {
    /* Private mode or full disk. Keep the in-memory value. */
  }
  publish(next)
}

const setFontSize = (fontSize: ReaderFontSize) => update({ fontSize })
const setLineComfort = (lineComfort: ReaderLineComfort) => update({ lineComfort })
const setSfxEnabled = (sfxEnabled: boolean) => update({ sfxEnabled })

export function useReaderPreferences() {
  const prefs = useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined,
  )
  return {
    prefs: prefs ?? DEFAULT_READER_PREFERENCES,
    ready: prefs !== undefined,
    setFontSize,
    setLineComfort,
    setSfxEnabled,
  }
}
