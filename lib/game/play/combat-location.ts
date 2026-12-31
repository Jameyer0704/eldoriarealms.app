import { encounterLocation } from "@/lib/game/explore/combat-rewards"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { resolveLocationId } from "@/lib/game/locations"
import { projectHarborOpeningView } from "@/lib/game/play/harbor-opening-view"
import type { StoryMemory } from "@/lib/game/story-memory"

/** Location ids to try when the play board and the saved player row disagree. */
export function combatLocationCandidates(
  memory: Record<string, unknown> | null | undefined,
  playerLocation: string | null | undefined,
): string[] {
  const ids: string[] = []
  const push = (value: string | null | undefined) => {
    const id = (value ?? "").trim()
    if (!id || ids.includes(id)) return
    ids.push(id)
  }
  // Solo openings still store the court seed on the player row. Combat follows
  // the same harbor board the play view is already showing.
  if (memory) {
    const world = memory.world
    const board =
      world && typeof world === "object" && !Array.isArray(world)
        ? (world as { currentLocationId?: unknown }).currentLocationId
        : undefined
    const opening = projectHarborOpeningView(
      memory as unknown as StoryMemory,
      playerLocation,
      typeof board === "string" ? board : undefined,
    )
    push(resolveLocationId(opening.scene?.where))
    push(opening.scene?.where)
  }
  push(resolveExploreBoardLocationId(memory, playerLocation ?? ""))
  push(encounterLocation(playerLocation ?? null))
  push(resolveLocationId(playerLocation))
  push(playerLocation)
  const world = memory?.world
  if (world && typeof world === "object" && !Array.isArray(world)) {
    const current = (world as { currentLocationId?: unknown }).currentLocationId
    if (typeof current === "string") push(current)
  }
  const scene = memory?.scene
  if (scene && typeof scene === "object" && !Array.isArray(scene)) {
    const where = (scene as { where?: unknown }).where
    if (typeof where === "string") {
      push(resolveLocationId(where))
      push(where)
    }
  }
  return ids
}
