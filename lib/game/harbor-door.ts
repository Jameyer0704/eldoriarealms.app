import { canvasPosition } from "@/lib/game/world-canvas"
import { requestedStop, stops } from "@/lib/game/world-view"
import { placeLabel } from "@/lib/game/place-label"
import { locationById, resolveLocationId } from "@/lib/game/locations"

function harborCanvasName(current: string): string {
  const id = resolveLocationId(current)
  if (!id) return current
  const record = locationById(id)
  return record.stop ?? record.name
}

function requestedDoorStop(action: string) {
  const direct = requestedStop(action)
  if (direct) return direct
  const command = action.trim().replace(/[.!]+$/, "").toLowerCase()
  const match = command.match(
    /^(?:(?:please|i|we)\s+)?(?:go|walk|step|head)\s+through\s+(?:the\s+)?(.+)$/,
  )
  if (!match?.[1]) return undefined
  const dest = match[1].trim()
  if (/^(?:lantern (?:&|and) lark|tavern|pub|bar|inn|taproom)$/.test(dest)) return "tavern" as const
  if (/^(?:harbou?r docks?|(?:lantern )?quay|docks?|pier)$/.test(dest)) return "quay" as const
  return requestedStop(`I enter ${dest}.`)
}

function harborPosition(current: string) {
  return canvasPosition(harborCanvasName(current)) ?? canvasPosition(current)
}

/** One authored door, both ways. Other places still follow normal travel rules. */
export function harborDoorJourney(action: string, current: string) {
  const position = harborPosition(current)
  if (position?.area !== "harbor") return
  const stop = requestedDoorStop(action)
  if (position.id !== "tavern" && stop === "tavern") return {
    to: stops.tavern,
    narration: "You push through the door of the Lantern & Lark. The noise of the docks falls away. Lamplight pools on the timber floor; there’s an open seat by the hearth and room at the bar.",
  }
  if (position.id === "tavern" && stop === "quay") return {
    to: placeLabel(stops.quay),
    narration: "You step back onto Harbor Docks. The salt wind catches your cloak, and the tavern’s warm windows glow behind you.",
  }
}

/** A door move that names the place the hero already occupies. */
export function harborDoorAlreadyHere(action: string, current: string): boolean {
  const position = harborPosition(current)
  if (position?.area !== "harbor") return false
  const stop = requestedDoorStop(action)
  return Boolean(stop && position.id === stop)
}
