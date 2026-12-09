"use client"

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"

interface GameSettings {
  enableVoice: boolean
  enableImages: boolean
  matureMode: boolean
}

interface GameSettingsContextValue extends GameSettings {
  setEnableVoice: (enabled: boolean) => void
  setEnableImages: (enabled: boolean) => void
  setMatureMode: (enabled: boolean) => void
  updateSettings: (settings: Partial<GameSettings>) => void
}

const defaultSettings: GameSettings = {
  // Off until the player opts in. Voice and images are paid, and a default-on
  // switch spends quota (or shows an error) on every narration.
  enableVoice: false,
  enableImages: false,
  matureMode: false,
}

const GameSettingsContext = createContext<GameSettingsContextValue | null>(null)

const SETTINGS_KEY = "eldoria_settings"

export function GameSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<GameSettings>(defaultSettings)
  const [isLoaded, setIsLoaded] = useState(false)

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        setSettings((prev) => ({
          enableVoice: parsed.enableVoice ?? prev.enableVoice,
          enableImages: parsed.enableImages ?? prev.enableImages,
          // Mature mode is stored on the campaign (content_mode), not in this
          // browser flag. Reading it here used to light the switch while the
          // model stayed in standard mode.
          matureMode: prev.matureMode,
        }))
      }
    } catch (e) {
      console.warn("Failed to load game settings:", e)
    }
    setIsLoaded(true)
  }, [])

  // Save settings to localStorage when they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    }
  }, [settings, isLoaded])

  const setEnableVoice = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, enableVoice: enabled }))
  }, [])

  const setEnableImages = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, enableImages: enabled }))
  }, [])

  const setMatureMode = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, matureMode: enabled }))
  }, [])

  const updateSettings = useCallback((newSettings: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }))
  }, [])

  return (
    <GameSettingsContext.Provider
      value={{
        ...settings,
        setEnableVoice,
        setEnableImages,
        setMatureMode,
        updateSettings,
      }}
    >
      {children}
    </GameSettingsContext.Provider>
  )
}

export function useGameSettings() {
  const context = useContext(GameSettingsContext)
  if (!context) {
    throw new Error("useGameSettings must be used within a GameSettingsProvider")
  }
  return context
}

// Hook for components that might be outside the provider
export function useGameSettingsSafe(): GameSettingsContextValue {
  const context = useContext(GameSettingsContext)

  // Return defaults if outside provider
  if (!context) {
    return {
      ...defaultSettings,
      setEnableVoice: () => {},
      setEnableImages: () => {},
      setMatureMode: () => {},
      updateSettings: () => {},
    }
  }

  return context
}
