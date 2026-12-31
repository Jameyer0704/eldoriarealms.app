import { locationById, resolveLocationId } from "@/lib/game/locations"
import { placeLabel } from "@/lib/game/place-label"

/** Player-facing explanation for a locked road. Never print the stored flag itself. */
export function lockedTravelMessage(destination: string, flag: string): string {
  let place = ""
  try {
    const id = resolveLocationId(destination)
    if (id === "loc_lantern_bridge") {
      place = "Rivervale"
    } else if (id) {
      const location = locationById(id)
      place = placeLabel(location.stop ?? location.name)
    }
  } catch {
    // An unknown destination still gets a readable sentence.
  }
  const inSentence = place.replace(/^The /, "the ")
  const road = place ? "The road to " + inSentence : "This road"
  const chapter = /^chapter[_-]([0-9]+)[_-](?:complete|completed|done)$/i.exec(flag)
  if (chapter) return road + " opens after you finish Chapter " + chapter[1] + "."
  return road + " is not open yet. Continue your journey to find a way through."
}
