import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"

export function mergeExploreIntoStoryMemory(
  storyMemory: Record<string, unknown>,
  patch: Partial<ExplorePersistedState>,
): Record<string, unknown> {
  const current = parseExploreState(storyMemory.explore)
  const next: ExplorePersistedState = {
    pos: { ...current.pos, ...patch.pos },
    shops: { ...current.shops, ...patch.shops },
    takenLoot: patch.takenLoot ?? current.takenLoot,
    mode: patch.mode ?? current.mode,
  }
  const previous = storyMemory.explore
  const other = previous && typeof previous === "object" && !Array.isArray(previous) ? previous : {}
  return { ...storyMemory, explore: { ...other, ...next } }
}