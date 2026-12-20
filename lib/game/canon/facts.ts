import type { CanonFact } from "@/lib/game/canon/types"

export function factTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2),
  )
}

export function factOverlap(a: string, b: string): number {
  const ta = factTokens(a)
  const tb = factTokens(b)
  if (ta.size === 0 || tb.size === 0) return 0
  let inter = 0
  for (const t of ta) if (tb.has(t)) inter++
  return inter / Math.max(ta.size, tb.size)
}

export function mergeOrAppendFact(
  facts: CanonFact[],
  incoming: Omit<CanonFact, "id">,
  turn: number,
): CanonFact[] {
  const dup = facts.find(
    (f) =>
      f.scope === incoming.scope &&
      f.subjectId === incoming.subjectId &&
      factOverlap(f.text, incoming.text) >= 0.75,
  )
  if (dup) {
    return facts.map((f) =>
      f.id === dup.id
        ? {
            ...f,
            text: incoming.text.slice(0, 120),
            turn,
            weight: Math.max(f.weight, incoming.weight) as 1 | 2 | 3,
          }
        : f,
    )
  }
  const id = `fact_${turn}_${facts.length + 1}`
  const next = [...facts, { ...incoming, id, turn }]
  return evictFacts(next)
}

export function evictFacts(facts: CanonFact[]): CanonFact[] {
  const pinned = facts.filter((f) => f.pinned || f.weight === 3)
  const rest = facts.filter((f) => !f.pinned && f.weight !== 3)
  const room = Math.max(0, 60 - pinned.length)
  return [...pinned, ...rest.slice(-room)]
}