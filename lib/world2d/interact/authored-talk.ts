import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"

/** Both 2D talk handlers use the narrator unless an authored line replaces it. */
export async function finishWorld2dNpcTalk(
  context: NpcTalkContext,
  narrator: (context: NpcTalkContext) => Promise<void>,
): Promise<void> {
  let authored = null
  try {
    authored = context.dialogueRequest ? await getWorld2dNpcDialogue(context.dialogueRequest) : null
  } catch {
    authored = null
  }
  if (!authored?.text?.trim()) await narrator(context)
}
