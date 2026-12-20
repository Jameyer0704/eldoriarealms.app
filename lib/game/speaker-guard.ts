/** Pronouns and placeholders must never become NPC portrait ids. */
const BLOCKED_SPEAKER = new Set([
  "she",
  "he",
  "they",
  "it",
  "i",
  "we",
  "you",
  "someone",
  "somebody",
  "anyone",
  "everyone",
  "nobody",
  "the stranger",
  "a stranger",
  "the voice",
  "a voice",
  "narrator",
  "dungeon master",
  "the story",
])

export function isBlockedSpeakerName(name: string | null | undefined): boolean {
  if (!name?.trim()) return true
  const key = name.trim().toLowerCase().replace(/\s+/g, " ")
  if (BLOCKED_SPEAKER.has(key)) return true
  if (/^(?:she|he|they|it)\s*\/\s*/.test(key)) return true
  if (key.includes(":")) return true
  const tokens = key.split(/[^a-z]+/).filter(Boolean)
  if (tokens.length === 1 && tokens[0]!.length <= 1) return true
  if (tokens.some((token) => BLOCKED_SPEAKER.has(token))) return true
  return false
}

export function canonicalSpeakerName(name: string | null | undefined): string | null {
  if (isBlockedSpeakerName(name)) return null
  return name!.trim()
}