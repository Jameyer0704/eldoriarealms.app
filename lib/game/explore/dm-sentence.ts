import type { PlayerAction } from "@/lib/game/explore/schema"
import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import { locationById } from "@/lib/game/locations"

function hotspotLabel(scene: ExploreScene, hotspotId: string): string {
  const hs =
    scene.hotspots.find((h) => h.id === hotspotId) ??
    scene.hotspots.find((h) => h.refId === hotspotId)
  return hs?.label ?? hotspotId.replace(/-/g, " ")
}

/** Canonical player sentence for a validated structured explore action (explore-mode §5). */
export function buildExploreCanonicalSentence(
  scene: ExploreScene,
  action: PlayerAction,
  hotspot?: ExploreHotspot,
): string {
  const label = hotspot?.label ?? (action.target ? hotspotLabel(scene, action.target.id) : "the scene")

  switch (action.verb) {
    case "inspect":
      return `I inspect ${label}.`
    case "talk":
      return `I talk to ${label}.`
    case "pick_up":
      return `I take ${label}.`
    case "open":
      return `I open ${label}.`
    case "go_through":
      return `I set out for ${label}.`
    case "attack":
      return `I attack ${label}.`
    case "buy":
      return `I browse ${label}.`
    case "steal":
      return `I try to steal from ${label}.`
    case "pick_lock":
      return `I try to pick the lock on ${label}.`
    case "flirt":
      return `I flirt with ${label}.`
    case "give_gift":
      return `I offer a gift to ${label}.`
    case "use_item":
      return `I use an item on ${label}.`
    case "cast":
      return action.spellId ? `I cast ${action.spellId}!` : `I cast a spell at ${label}.`
    case "travel": {
      let dest = label
      try {
        if (action.target?.kind === "location") dest = locationById(action.target.id as never).name
      } catch {
        dest = label
      }
      return `I set out for ${dest}.`
    }
    case "wait":
      return "I wait and watch."
    default:
      return `I interact with ${label}.`
  }
}