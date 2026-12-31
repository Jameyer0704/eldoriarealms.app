import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import { isQuestNarration } from "@/lib/world2d/npc/dialogue-request"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"

/** Both 2D talk handlers use the narrator unless an authored line replaces it. */
export async function finishWorld2dNpcTalk(
  context: NpcTalkContext,
  narrator: (context: NpcTalkContext) => Promise<void>,
  hideQuestPanel?: () => void,
): Promise<void> {
  let authored = null
  try {
    authored = context.dialogueRequest ? await getWorld2dNpcDialogue(context.dialogueRequest) : null
  } catch {
    authored = null
  }
  if (isQuestNarration(authored)) hideQuestPanel?.()
  if (!authored?.text?.trim()) await narrator(context)
}
