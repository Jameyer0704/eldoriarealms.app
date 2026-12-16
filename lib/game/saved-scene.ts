import { sanitizeField } from "@/lib/ai/sanitize"
import { placeLabel } from "./place-label"
import type { StoryMemory } from "./story-memory"

// A solo player's saved row moves with confirmed narration. The asynchronous
// summary may still be describing the previous stop. Keep this a projection
// so a read never overwrites the saved story or a shared party scene.
export function savedScene(memory: StoryMemory, location: string | null | undefined, seats: number | null | undefined): StoryMemory {
  if (seats !== 1 || !location?.trim() || !memory.scene) return memory
  const where = placeLabel(sanitizeField(location, 80))
  if (!where) return memory
  const moved = placeLabel(memory.scene.where ?? "").toLowerCase() !== where.toLowerCase()
  return {
    ...memory,
    places: (memory.places ?? []).filter(place => typeof place === "string").map(placeLabel),
    scene: { ...memory.scene, where, present: moved ? [] : memory.scene.present },
  }
}
