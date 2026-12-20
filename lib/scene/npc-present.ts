import type { StoryMemory } from "@/lib/game/story-memory"

/** Mirrors `presentNpcIdsFromMemory` in dm-context (canon-only resolution). */
export function presentNpcIdsFromMemory(memory: StoryMemory): string[] {
  const present = memory.scene.present ?? []
  const ids: string[] = []
  for (const token of present) {
    const byId = memory.npcs.find((n) => n.id === token)
    if (byId) {
      ids.push(byId.id)
      continue
    }
    const byName = memory.npcs.find((n) => n.name === token)
    if (byName) ids.push(byName.id)
  }
  return ids
}