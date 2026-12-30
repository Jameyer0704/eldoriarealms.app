import { eldoriaLocationPlatePath, eldoriaPortraitPath } from "@/lib/art/eldoria-plates"
import type { SceneSpec } from "@/lib/scene/types"

/** Location plate plus optional NPC portrait paths (unchecked fallback artwork). */
export function sceneFallbackCompositeUrl(spec: SceneSpec): string {
  const plate = eldoriaLocationPlatePath(spec.locationId, spec.timeOfDay)
  const npcs = spec.characters.filter((c) => c.id !== "player").slice(0, 2)
  if (npcs.length === 0) return plate
  const portraits = npcs
    .map((c) => eldoriaPortraitPath(c.id, c.mood))
    .filter((path) => path.length > 0)
    .join(",")
  if (!portraits) return plate
  return `${plate}#portraits=${portraits}`
}