export const READER_PREFS_KEY = "eldoria_reader"

export type ReaderFontSize = "sm" | "base" | "lg" | "xl"
export type ReaderLineComfort = "normal" | "relaxed"

export interface ReaderPreferences {
  fontSize: ReaderFontSize
  lineComfort: ReaderLineComfort
  sfxEnabled: boolean
}

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  fontSize: "base",
  lineComfort: "normal",
  sfxEnabled: false,
}

const FONT_SIZES = new Set<ReaderFontSize>(["sm", "base", "lg", "xl"])
const LINE_COMFORT = new Set<ReaderLineComfort>(["normal", "relaxed"])

export function parseReaderPreferences(raw: string | null): ReaderPreferences {
  if (!raw) return { ...DEFAULT_READER_PREFERENCES }
  try {
    const parsed = JSON.parse(raw) as Partial<ReaderPreferences>
    const fontSize = FONT_SIZES.has(parsed.fontSize as ReaderFontSize)
      ? (parsed.fontSize as ReaderFontSize)
      : DEFAULT_READER_PREFERENCES.fontSize
    const lineComfort = LINE_COMFORT.has(parsed.lineComfort as ReaderLineComfort)
      ? (parsed.lineComfort as ReaderLineComfort)
      : DEFAULT_READER_PREFERENCES.lineComfort
    return {
      fontSize,
      lineComfort,
      sfxEnabled: parsed.sfxEnabled === true,
    }
  } catch {
    return { ...DEFAULT_READER_PREFERENCES }
  }
}