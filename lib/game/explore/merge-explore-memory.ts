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
    world2d: patch.world2d ?? current.world2d,
  }
  // A position or mode update must never replace the server-owned encounter.
  const previous = storyMemory.explore
  const explore =
    previous && typeof previous === "object" && "combat" in previous
      ? { ...next, combat: previous.combat }
      : next
  return { ...storyMemory, explore }
}
