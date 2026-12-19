import type { NpcEventKind, NpcMemoryEntry } from "./types"

const KIND_LABEL: Partial<Record<NpcEventKind, string>> = {
  kindness: "You were kind when it mattered.",
  flirt: "You flirted, and they noticed.",
  shared_moment: "You shared a quiet moment together.",
  gift_loved: "You gave a gift they treasured.",
  gift_liked: "You gave a thoughtful gift.",
  gift_disliked: "You gave a gift that missed the mark.",
  gift_hated: "You gave a gift that hurt.",
  promise_kept: "You kept your promise.",
  promise_broken: "You broke a promise.",
  helped_goal: "You helped with something they needed.",
  defended: "You defended them.",
  confided: "You confided in them.",
  kept_secret: "You kept their secret.",
  lied: "They learned you lied.",
  betrayed: "You betrayed their trust.",
  ignored: "You ignored them when they needed you.",
  insulted: "You insulted them.",
  boundary_crossed: "You crossed a boundary.",
  rival_attention: "They saw warmth you showed someone else.",
  apology: "You apologized sincerely.",
}

export function memoryTextForKind(kind: NpcEventKind, npcName: string): string {
  const base = KIND_LABEL[kind] ?? "Something shifted between you."
  return `${base} (${npcName})`.slice(0, 100)
}

export function appendMemoryEntry(
  memory: NpcMemoryEntry[],
  entry: NpcMemoryEntry,
): NpcMemoryEntry[] {
  return [...memory.filter((m) => m.id !== entry.id), entry].slice(-12)
}

export function pickMemoryForPrompt(memory: NpcMemoryEntry[], limit = 3): NpcMemoryEntry[] {
  const sorted = [...memory].sort((a, b) => {
    if (b.weight !== a.weight) return b.weight - a.weight
    return b.turn - a.turn
  })
  return sorted.slice(0, limit)
}