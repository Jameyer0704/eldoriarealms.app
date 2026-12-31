import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import { isQuestNarration, isQuestStartGreeting } from "@/lib/world2d/npc/dialogue-request"
import { showGreetingBeforeNarrator } from "@/lib/world2d/npc/show-greeting"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"

const sentQuestStarts = new WeakSet<NpcTalkContext>()
const pendingQuestStarts = new Map<string, NpcTalkContext>()

/** Both 2D talk handlers show a quest-start greeting before sending the narrator turn. */
export async function finishWorld2dNpcTalk(
  context: NpcTalkContext,
  narrator: (context: NpcTalkContext) => Promise<void>,
  hideQuestPanel?: () => void,
  showGreeting?: (context: NpcTalkContext) => void,
): Promise<void> {
  const key = (context.locationId || context.mapId) + ":" + context.npc_id
  if (sentQuestStarts.has(context) || pendingQuestStarts.has(key)) return
  let authored = null
  try {
    authored = context.dialogueRequest ? await getWorld2dNpcDialogue(context.dialogueRequest) : null
  } catch {
    authored = null
  }
  if (sentQuestStarts.has(context)) return
  if (isQuestStartGreeting(authored)) {
    if (pendingQuestStarts.has(key)) return
    sentQuestStarts.add(context)
    pendingQuestStarts.set(key, context)
    const greeting = { id: authored.id, context: authored.context, text: authored.text }
    const displayed = { ...context, authoredGreeting: greeting }
    try {
      if (showGreeting) showGreetingBeforeNarrator(() => showGreeting(displayed))
      await narrator(displayed)
    } finally {
      pendingQuestStarts.delete(key)
    }
    return
  }
  if (isQuestNarration(authored)) hideQuestPanel?.()
  if (!authored?.text?.trim()) await narrator(context)
}
