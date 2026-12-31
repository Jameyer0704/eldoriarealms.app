import { arrivalAt } from "@/lib/game/arrival"
import { locationById, resolveLocationId } from "@/lib/game/locations"
import { placeLabel } from "@/lib/game/place-label"
import type { StoryMemory } from "@/lib/game/story-memory"
import { isTideComplete, readTide } from "@/lib/game/tideglass"
import { readWorldClock } from "@/lib/game/world-clock"

function locationLabel(location: string | null | undefined): string {
  const raw = (location ?? "").trim()
  if (!raw) return ""
  const id = resolveLocationId(raw)
  if (!id) return raw
  try {
    const row = locationById(id)
    return row.stop ?? row.name ?? raw
  } catch {
    return raw
  }
}

function presentWith(companion: string, present: string[] | undefined): string[] {
  const rows = Array.isArray(present) ? present.filter((row) => typeof row === "string" && row.trim()) : []
  if (rows.some((row) => row.trim().toLowerCase() === companion.trim().toLowerCase())) return rows
  return [companion, ...rows]
}

/**
 * The solo template seeds a later court night. The Harbor board's first page
 * is the authored dusk opening, so the play view uses that clock and cast
 * until the tide chapter records its first move.
 */
export function projectHarborOpeningView(
  memory: StoryMemory,
  location: string | null | undefined,
  boardLocation?: string | null,
): StoryMemory {
  const tide = readTide(memory.tideglass)
  // parseStoryMemory drops an unused tideglass start, so a missing save still
  // means the harbor chapter has not moved yet.
  if (tide && (isTideComplete(tide) || tide.moves.length > 0)) return memory
  const arrival =
    arrivalAt(locationLabel(location)) ??
    arrivalAt(location) ??
    arrivalAt(locationLabel(boardLocation)) ??
    arrivalAt(boardLocation) ??
    arrivalAt(locationLabel(memory.scene?.where)) ??
    arrivalAt(memory.scene?.where)
  if (!arrival) return memory
  const clock = readWorldClock(memory as unknown as Record<string, unknown>)
  return {
    ...memory,
    clock: { day: clock.day, time: "dusk" },
    scene: {
      ...memory.scene,
      where: placeLabel(arrival.location),
      present: presentWith(arrival.companion, memory.scene?.present),
      timeOfDay: "dusk",
    },
  }
}
