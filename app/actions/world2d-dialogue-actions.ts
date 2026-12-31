"use server"

import { isWorld2dDevSandboxEnabled } from "@/lib/world2d/dev-sandbox"
import type { NpcDialogueResponse, NpcDialogueRequest } from "@/lib/world2d/npc/dialogue-request"
import { selectNpcTalkDialogue } from "@/lib/world2d/npc/select-talk-dialogue"

/** Read-only: returns one PG-13 line selected for this conversation. */
export async function getWorld2dNpcDialogue(
  request: NpcDialogueRequest,
): Promise<NpcDialogueResponse> {
  try {
    if (!isWorld2dDevSandboxEnabled()) {
      const { requirePlayUser } = await import("@/lib/auth")
      await requirePlayUser()
    }
    return selectNpcTalkDialogue(request, { includeQuestNarration: true })
  } catch {
    // Keep the existing dialogue panel when authored dialogue is unavailable.
    return null
  }
}
