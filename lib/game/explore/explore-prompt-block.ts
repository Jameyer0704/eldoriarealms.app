import type { PlayerAction } from "@/lib/game/explore/schema"
import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import { placeLabel } from "@/lib/game/place-label"

/** Volatile ≤300 char block appended to the DM prompt on structured explore turns. */
export function buildExplorePromptBlock(input: {
  scene: ExploreScene
  action: PlayerAction
  hotspot?: ExploreHotspot
  avatar?: { x: number; y: number }
}): string {
  const where = placeLabel(input.scene.locationId.replace(/^loc[-_]/, "").replace(/_/g, "-"))
  const target = input.hotspot?.label ?? input.action.target?.id ?? "target"
  const pos =
    input.avatar != null
      ? ` Avatar at (${input.avatar.x.toFixed(2)}, ${input.avatar.y.toFixed(2)}).`
      : ""
  const line = `Explore: ${input.action.verb} ${target} at ${where}.${pos}`
  return line.length <= 300 ? line : line.slice(0, 297) + "…"
}