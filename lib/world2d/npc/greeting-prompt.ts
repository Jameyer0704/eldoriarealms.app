import "server-only"
import { loadAuthoredDialogue } from "@/lib/content/authored"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ExploreHotspot } from "@/lib/game/explore/schema"
import { talkDialogueNpcId } from "./dialogue-request"
import { playerDialogueText } from "./player-dialogue"

/** Resolve only server-side PG-13 content for the NPC the player selected. */
export function authoredGreetingPrompt(
  request: ExploreActionRequest,
  hotspot: ExploreHotspot | undefined,
): string {
  if (
    !request.authoredGreetingId ||
    request.action.verb !== "talk" ||
    request.action.target?.kind !== "npc" ||
    hotspot?.type !== "npc"
  )
    return ""
  try {
    const npc = talkDialogueNpcId(hotspot.refId ?? hotspot.id.replace(/^hs-npc-/, ""))
    const row = loadAuthoredDialogue().find((line) => line.id === request.authoredGreetingId)
    if (
      !row ||
      talkDialogueNpcId(row.npc_id) !== npc ||
      (row.context !== "greeting" && row.context !== "idle") ||
      row.rating !== "pg13" ||
      row.conditions?.mature_mode === true ||
      row.conditions?.explicit_text_gate
    )
      return ""
    const opening: string[] = []
    for (const line of row.lines) {
      if (line.speaker !== "npc") break
      const text = playerDialogueText(line.text)
      if (text) opening.push(text)
    }
    const text = opening.join(" ")
    if (!text.trim()) return ""
    return (
      `NPC just said: ${JSON.stringify(text)}. ` +
      "Continue from this greeting without repeating or contradicting it."
    )
  } catch {
    // The narrator turn can still start the quest if optional context is unavailable.
    return ""
  }
}
