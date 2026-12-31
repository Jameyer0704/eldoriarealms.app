import { BANNED_CLICHES } from "@/lib/game/repetition"

export const NARRATION_BANNED_PHRASES = [
  ...BANNED_CLICHES,
  "as an ai",
  "as a language model",
  "i'm an ai",
  "i am an ai",
  "language model",
  "chatgpt",
  "as the narrator",
  "dear player",
  "what would you like to do",
  "the story continues",
  "little did you know",
] as const

export const META_TALK =
  /\b(?:as an ai|as a language model|i(?:'m| am) an ai|language model|chatgpt|as the narrator|dear player|i cannot fulfill|i can't fulfill)\b/i

export const AS_YOU_TICK = /(?:^|[.!?]\s+|^\s*)as you\b/i

export function bannedPhraseHits(text: string): string[] {
  const lower = text.toLowerCase()
  const hits: string[] = []
  for (const phrase of NARRATION_BANNED_PHRASES) {
    if (lower.includes(phrase) && !hits.includes(phrase)) hits.push(phrase)
  }
  if (META_TALK.test(text) && !hits.includes("meta-talk")) hits.push("meta-talk")
  return hits
}

export function hasAsYouTick(text: string): boolean {
  return AS_YOU_TICK.test(text)
}
