"use client"

import { useState } from "react"
import { toast } from "sonner"
import { toggleTurnReactionAction } from "@/app/actions/reaction-actions"
import {
  TURN_REACTION_KEYS,
  TURN_REACTION_LABELS,
  type TurnReactionKey,
  type TurnReactions,
} from "@/lib/game/turn-reactions"

export function TurnReactionBar({
  sessionId,
  eventId,
  active,
  reactions,
  onChange,
}: {
  sessionId: string
  eventId: string
  active: TurnReactionKey | null
  reactions: TurnReactions | undefined
  onChange: (next: TurnReactions | undefined) => void
}) {
  const [pending, setPending] = useState(false)

  const tap = (key: TurnReactionKey) => {
    if (pending) return
    const previous = reactions
    const optimistic = { ...(reactions ?? {}) }
    if (optimistic[eventId] === key) delete optimistic[eventId]
    else optimistic[eventId] = key
    const next = Object.keys(optimistic).length > 0 ? optimistic : undefined
    onChange(next)
    setPending(true)
    void toggleTurnReactionAction(sessionId, eventId, key)
      .then((result) => {
        if (!result.ok) {
          onChange(previous)
          const copy =
            result.code === "FULL"
              ? "You can mark 100 turns. Remove one first."
              : result.code === "FORBIDDEN"
                ? "Only the adventure owner can mark a turn."
                : result.code === "RATE"
                  ? "Too many changes. Try again in a minute."
                  : result.code === "NOT_NARRATION"
                    ? "Only story pages can be marked."
                    : result.code === "NOT_FOUND"
                      ? "This adventure is no longer available."
                      : "Could not mark that turn."
          toast.error(copy)
          return
        }
        onChange(result.turnReactions ?? undefined)
      })
      .catch(() => {
        onChange(previous)
        toast.error("Could not mark that turn.")
      })
      .finally(() => setPending(false))
  }

  return (
    <div
      className="mt-3 flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden"
      role="group"
      aria-label="Mark this turn"
    >
      {TURN_REACTION_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={active === key}
          disabled={pending}
          onClick={() => tap(key)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-primary/25 bg-primary/5 px-3 text-base text-muted-foreground aria-pressed:border-primary/50 aria-pressed:bg-primary/15 aria-pressed:text-primary"
        >
          {TURN_REACTION_LABELS[key]}
        </button>
      ))}
    </div>
  )
}