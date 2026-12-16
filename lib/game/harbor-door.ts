import { canvasPosition } from "@/lib/game/world-canvas"
import { requestedStop, stops } from "@/lib/game/world-view"
import { placeLabel } from "@/lib/game/place-label"

/** One authored door, both ways. Other places still follow normal travel rules. */
export function harborDoorJourney(action: string, current: string) {
  const position = canvasPosition(current)
  if (position?.area !== "harbor") return
  const stop = requestedStop(action)
  if (position.id !== "tavern" && stop === "tavern") return {
    to: stops.tavern,
    narration: "You push through the door of the Lantern & Lark. The noise of the docks falls away. Lamplight pools on the timber floor; there’s an open seat by the hearth and room at the bar.",
  }
  if (position.id === "tavern" && stop === "quay") return {
    to: placeLabel(stops.quay),
    narration: "You step back onto Harbor Docks. The salt wind catches your cloak, and the tavern’s warm windows glow behind you.",
  }
}
