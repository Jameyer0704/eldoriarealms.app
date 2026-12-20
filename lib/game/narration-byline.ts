import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { placeLabel } from "@/lib/game/place-label"
import { detectSpeakingNpcName, locationNamesInText } from "@/lib/game/scene-location"

/** Visible beat byline — omit generic placeholders like "The Story". */
export function narrationBeatTitle(
  message: string,
  sceneLocation?: string | null,
): string | null {
  const speaker = detectSpeakingNpcName(message)
  if (speaker) return speaker

  const prose = decodeNarrationMessage(message).narration
  const places = locationNamesInText(prose)
  if (places[0]) return places[0]

  const scene = placeLabel(sceneLocation?.trim() ?? "")
  if (scene) return scene

  return null
}