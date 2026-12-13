/** Detect repeated phrasing across consecutive DM narration turns. */

export const BANNED_CLICHES = [
  "little did you know",
  "shiver runs down",
  "shiver down your spine",
  "time stood still",
  "time seemed to stop",
  "eyes darkened with desire",
  "breath hitched",
  "heart skipped a beat",
  "the air crackled",
  "you feel a pull",
  "couldn't help but",
  "smirk played",
  "her orbs",
  "his orbs",
] as const

export function bannedClicheHits(text: string): string[] {
  const lower = text.toLowerCase()
  const hits: string[] = []
  for (const phrase of BANNED_CLICHES) {
    if (phrase.includes(" orbs")) {
      if (lower.includes(phrase)) hits.push(phrase)
    } else if (lower.includes(phrase)) {
      hits.push(phrase)
    }
  }
  return hits
}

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

export function choiceSetsCollapsed(previous: string[], current: string[]): boolean {
  const norm = (list: string[]) => list.map((choice) => choice.trim().toLowerCase()).filter(Boolean)
  const a = norm(previous)
  const b = norm(current)
  if (a.length === 0 || b.length === 0) return false
  if (a.join("|") === b.join("|")) return true
  const setA = new Set(a)
  let overlap = 0
  for (const item of b) if (setA.has(item)) overlap++
  return overlap / Math.max(a.length, b.length) >= 0.75
}

export function transcriptRepetitionReport(turns: string[]): {
  similarPairs: number
  repeatedLineCount: number
  clicheHits: string[]
} {
  let similarPairs = 0
  let repeatedLineCount = 0
  const clicheHits: string[] = []
  for (let i = 1; i < turns.length; i++) {
    const prev = turns[i - 1] ?? ""
    const cur = turns[i] ?? ""
    if (consecutiveTurnsTooSimilar(prev, cur)) similarPairs++
    repeatedLineCount += narrationLinesRepeated(prev, cur).length
    for (const hit of bannedClicheHits(cur)) {
      if (!clicheHits.includes(hit)) clicheHits.push(hit)
    }
  }
  return { similarPairs, repeatedLineCount, clicheHits }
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