"use client"

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"
import type { DifficultyMode } from "@/lib/game/difficulty"
import { parseDifficultyMode } from "@/lib/game/difficulty"

interface GameSettings {
  enableVoice: boolean
  enableImages: boolean
  matureMode: boolean
  difficulty: DifficultyMode
}

interface GameSettingsContextValue extends GameSettings {
  setEnableVoice: (enabled: boolean) => void
  setEnableImages: (enabled: boolean) => void
  setMatureMode: (enabled: boolean) => void
  setDifficulty: (mode: DifficultyMode) => void
  updateSettings: (settings: Partial<GameSettings>) => void
}

const defaultSettings: GameSettings = {
  enableVoice: false,
  enableImages: false,
  matureMode: false,
  difficulty: "standard",
}

const GameSettingsContext = createContext<GameSettingsContextValue | null>(null)

const SETTINGS_KEY = "eldoria_settings"

export function GameSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<GameSettings>(defaultSettings)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        setSettings((prev) => ({
          enableVoice: parsed.enableVoice ?? prev.enableVoice,
          enableImages: parsed.enableImages ?? prev.enableImages,
          matureMode: prev.matureMode,
          difficulty: parseDifficultyMode(parsed.difficulty),
        }))
      }
    } catch (e) {
      console.warn("Failed to load game settings:", e)
    }
    setIsLoaded(true)
  }, [])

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

  const setDifficulty = useCallback((mode: DifficultyMode) => {
    setSettings((prev) => ({ ...prev, difficulty: mode }))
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
        setDifficulty,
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

export function useGameSettingsSafe(): GameSettingsContextValue {
  const context = useContext(GameSettingsContext)

  if (!context) {
    return {
      ...defaultSettings,
      setEnableVoice: () => {},
      setEnableImages: () => {},
      setMatureMode: () => {},
      setDifficulty: () => {},
      updateSettings: () => {},
    }
  }

  return context
}