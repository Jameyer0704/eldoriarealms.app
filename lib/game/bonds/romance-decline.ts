import type { StoryMemory } from "@/lib/game/story-memory"

export function applyRomanceDecline(memory: StoryMemory, npcId: string): StoryMemory {
  const patch = <T extends { id: string; romanceDeclined?: boolean }>(rows: T[]): T[] =>
    rows.map((row) => (row.id === npcId ? { ...row, romanceDeclined: true } : row))
  return {
    ...memory,
    npcs: patch(memory.npcs),
    companions: patch(memory.companions),
  }
}