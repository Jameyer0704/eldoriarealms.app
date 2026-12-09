/** Detect repeated phrasing across consecutive DM narration turns. */

export function normalizeForRepetitionCheck(text: string): string {
  return text
    .toLowerCase()
    .replace(/\*\*/g, "")
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function openerFingerprint(text: string, words = 18): string {
  const norm = normalizeForRepetitionCheck(text)
  return norm.split(" ").slice(0, words).join(" ")
}

export function consecutiveTurnsTooSimilar(previous: string, current: string): boolean {
  if (!previous.trim() || !current.trim()) return false
  const a = openerFingerprint(previous)
  const b = openerFingerprint(current)
  if (a.length < 24 || b.length < 24) return a === b
  if (a === b) return true
  const aParts = a.split(" ")
  const bParts = b.split(" ")
  let prefix = 0
  for (let i = 0; i < Math.min(aParts.length, bParts.length, 14); i++) {
    if (aParts[i] === bParts[i]) prefix++
  }
  if (prefix >= 8) return true
  const aWords = new Set(aParts)
  const bWords = bParts
  let overlap = 0
  for (const w of bWords) {
    if (aWords.has(w) && w.length > 3) overlap++
  }
  const ratio = overlap / Math.max(1, Math.min(aWords.size, bWords.length))
  return ratio > 0.72
}

export function narrationLinesRepeated(previous: string, current: string): string[] {
  const prevLines = previous
    .split("\n")
    .map((l) => normalizeForRepetitionCheck(l))
    .filter((l) => l.length > 40)
  const curSet = new Set(
    current
      .split("\n")
      .map((l) => normalizeForRepetitionCheck(l))
      .filter((l) => l.length > 40),
  )
  return prevLines.filter((l) => curSet.has(l)).slice(0, 5)
}