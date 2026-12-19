import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { type HarborPort, portOpenings, sceneAndDialogue } from "@/lib/game/port-openings"

export function openingForHarborPort(port: HarborPort) {
  const opening = portOpenings[port]
  const prose = sceneAndDialogue(opening)
  return {
    scene: opening.scene,
    dialogue: opening.dialogue,
    ideas: [...opening.ideas],
    choices: [...opening.ideas],
    sceneAndDialogue: prose,
    companion: opening.companion,
    location: opening.location,
    prompt: opening.prompt,
  }
}

/** Persisted when encode fails; never substitutes Rivervale or guest-list fallbacks. */
export function harborOpeningFallback(port: HarborPort): string {
  const opening = openingForHarborPort(port)
  return encodeNarrationMessage(opening.sceneAndDialogue, opening.choices)
}