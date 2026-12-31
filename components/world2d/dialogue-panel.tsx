"use client"

import { useEffect, useState } from "react"
import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import {
  isQuestNarration,
  type NpcDialogueResponse,
} from "@/lib/world2d/npc/dialogue-request"

import { DialogueNameplate } from "@/components/world2d/dialogue-nameplate"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"
import { playerDialogueText } from "@/lib/world2d/npc/player-dialogue"

export type DialoguePanelProps = {
  open: boolean
  context: NpcTalkContext | null
  body?: string
  portraitSrc?: string | null
  onClose?: () => void
  overlayBottomPx?: number
  /** 2D host: leave quest conversations to the narrator without a generic panel. */
  hideForQuestNarration?: boolean
}

/** In-world dialogue frame after an NPC talk handoff. Does not call any AI API. */
export function DialoguePanel({ open, context, body, portraitSrc, onClose, overlayBottomPx, hideForQuestNarration }: DialoguePanelProps) {
  const request =
    open && context && body === undefined && !context.authoredGreeting
      ? context.dialogueRequest
      : undefined
  const [selected, setSelected] = useState<{
    request: typeof request
    dialogue: NpcDialogueResponse
  } | null>(null)

  useEffect(() => {
    if (!request) return
    let cancelled = false
    void getWorld2dNpcDialogue(request)
      .then((dialogue) => {
        if (!cancelled) setSelected({ request, dialogue })
      })
      .catch(() => {
        if (!cancelled) setSelected({ request, dialogue: null })
      })
    return () => {
      cancelled = true
    }
  }, [request])

  if (!open || !context) return null
  const response = request && selected?.request === request ? selected.dialogue : null
  if (
    hideForQuestNarration &&
    request &&
    (selected?.request !== request || isQuestNarration(response))
  )
    return null
  const authored = response && !isQuestNarration(response) ? response : null
  const line =
    body !== undefined
      ? playerDialogueText(body, context)
      : (playerDialogueText(context.authoredGreeting?.text, context) ??
        playerDialogueText(authored?.text, context))
  const lifted = typeof overlayBottomPx === "number"
  return (
    <section
      data-testid="dialogue-panel"
      className={`${lifted ? "fixed max-h-40 overflow-y-auto z-[60]" : "fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] max-h-[45dvh] overflow-y-auto z-[60] md:absolute md:bottom-3 md:right-[28rem] md:z-40 md:max-h-none md:overflow-visible"} inset-x-3 rounded-lg border-2 border-[#2a1b33] bg-[#161e2c]/95 p-3 text-[#f6ecdc] shadow-xl`}
      style={{ minHeight: lifted ? 96 : 120, ...(lifted ? { bottom: overlayBottomPx } : {}) }}
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded border border-[#c68a45] bg-[#26324a]"
          aria-hidden
        >
          {portraitSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={portraitSrc} alt="" className="h-full w-full object-cover object-top" />
          ) : (
            <span className="text-xs text-[#b9c4d2]">{context.name.slice(0, 1)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <DialogueNameplate name={context.name} role={context.role} />
          <p className="mt-1 text-[15px] leading-snug">
            {line ??
              `${context.name} is here at ${context.locationName}.${
                context.activeQuest ? ` ${context.activeQuest.title} is underway.` : ""
              }`}
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 text-sm text-[#f2be72]"
            style={{ minHeight: 44, minWidth: 44 }}
          >
            Close
          </button>
        ) : null}
      </div>
    </section>
  )
}
