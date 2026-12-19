import type { StoryMemory } from "@/lib/game/story-memory"
import {
  affinityWord,
  tensionWord,
  trustWord,
  type MeterKind,
} from "./meter-words"

export interface BondWordNote {
  id: string
  name: string
  meter: MeterKind
  direction: "rises" | "falls"
}

function scanRow(
  id: string,
  name: string,
  prev: { affection: number; trust?: number; tension?: number },
  next: { affection: number; trust?: number; tension?: number },
  out: BondWordNote[],
) {
  const pairs: Array<{ meter: MeterKind; prev: number; next: number; word: (n: number) => string }> = [
    { meter: "Affinity", prev: prev.affection, next: next.affection, word: affinityWord },
    { meter: "Trust", prev: prev.trust ?? 0, next: next.trust ?? 0, word: trustWord },
    { meter: "Tension", prev: prev.tension ?? 0, next: next.tension ?? 0, word: tensionWord },
  ]
  for (const { meter, prev: p, next: n, word } of pairs) {
    if (p === n) continue
    const prevWord = word(p)
    const nextWord = word(n)
    if (prevWord === nextWord) continue
    out.push({
      id: `${id}:${meter}`,
      name,
      meter,
      direction: n > p ? "rises" : "falls",
    })
  }
}

export function diffBondWordNotes(prev: StoryMemory, next: StoryMemory): BondWordNote[] {
  const notes: BondWordNote[] = []
  for (const c of next.companions) {
    const was = prev.companions.find((p) => p.id === c.id)
    if (!was) continue
    scanRow(c.id, c.name, was, c, notes)
  }
  for (const n of next.npcs) {
    const was = prev.npcs.find((p) => p.id === n.id)
    if (!was) continue
    scanRow(n.id, n.name, was, n, notes)
  }
  return notes
}