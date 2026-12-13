"use client"

import { useState } from "react"
import { toast } from "sonner"
import { PINNED_FACT_CAP } from "@/lib/game/pinned-facts"
import type { PinnedFact } from "@/lib/game/pinned-facts"
import { removePinnedFact } from "@/lib/game/pinned-facts"
import { addPinnedFactAction, removePinnedFactAction } from "@/app/actions/pinned-facts-actions"

export function PinnedFactsPanel({
  facts,
  canEdit,
  sessionId,
  onChange,
}: {
  facts: readonly PinnedFact[]
  canEdit: boolean
  sessionId?: string
  onChange?: (facts: PinnedFact[]) => void
}) {
  const [draft, setDraft] = useState("")
  const [pending, setPending] = useState<string | null>(null)

  const addFact = async () => {
    if (!sessionId || !onChange || pending) return
    if (!draft.trim()) {
      toast.message("Write a fact first.")
      return
    }
    setPending("add")
    try {
      const result = await addPinnedFactAction(sessionId, draft)
      if (!result.ok) {
        const copy =
          result.code === "FICTION_LIMIT"
            ? "That fact can't be pinned. Try a different one."
            : result.code === "FORBIDDEN"
              ? "Only the adventure owner can pin facts."
              : result.code === "RATE"
                ? "Too many changes. Try again in a minute."
                : result.code === "NOT_FOUND"
                  ? "This adventure is no longer available."
                  : result.code === "FULL"
                    ? "You can pin up to 8 facts."
                    : result.code === "DUPLICATE"
                      ? "That fact is already pinned."
                      : result.code === "EMPTY"
                        ? "Write a fact first."
                        : "That fact can't be saved."
        toast.error(copy)
        return
      }
      onChange(result.pinnedFacts)
      setDraft("")
      toast.success("Fact pinned.")
    } catch {
      toast.message("That fact can't be saved.")
    } finally {
      setPending(null)
    }
  }

  const removeFact = async (id: string) => {
    if (!sessionId || !onChange || pending) return
    const snapshot = [...facts]
    onChange(removePinnedFact(snapshot, id))
    setPending(id)
    try {
      const result = await removePinnedFactAction(sessionId, id)
      if (!result.ok) {
        onChange(snapshot)
        const copy =
          result.code === "FORBIDDEN"
            ? "Only the adventure owner can pin facts."
            : result.code === "RATE"
              ? "Too many changes. Try again in a minute."
              : result.code === "NOT_FOUND"
                ? "This adventure is no longer available."
                : "Could not remove that fact."
        toast.error(copy)
        return
      }
      onChange(result.pinnedFacts)
      toast.success("Fact removed.")
    } catch {
      onChange(snapshot)
      toast.message("Could not remove that fact.")
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden space-y-2 border-t border-border px-3 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">Pinned Facts</p>
        <p className="text-xs text-muted-foreground break-words">
          Facts the narrator keeps. They never override the story rules.
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">{facts.length}/{PINNED_FACT_CAP}</p>
      </div>
      {facts.length === 0 ? (
        <p className="text-xs text-muted-foreground break-words">
          {canEdit ? "Pin a fact the narrator should remember." : "No pinned facts yet."}
        </p>
      ) : (
        <ul className="space-y-2 min-w-0">
          {facts.map((row) => (
            <li key={row.id} className="flex gap-2 items-start min-w-0">
              <p className="text-sm break-words min-w-0 flex-1">{row.text}</p>
              {canEdit ? (
                <button
                  type="button"
                  className="min-h-[44px] min-w-[44px] shrink-0 rounded-md border border-border text-base px-2"
                  aria-label="Remove pinned fact"
                  disabled={pending === row.id}
                  onClick={() => void removeFact(row.id)}
                >
                  Remove
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {canEdit && sessionId && onChange ? (
        <div className="space-y-2 min-w-0">
          <input
            type="text"
            value={draft}
            maxLength={160}
            autoComplete="off"
            enterKeyHint="done"
            aria-label="Pinned fact"
            placeholder="A fact this adventure should remember"
            disabled={pending === "add"}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                void addFact()
              }
            }}
            className="text-base min-h-[44px] w-full min-w-0 rounded-lg border border-border bg-background px-3"
          />
          <button
            type="button"
            className="min-h-[44px] w-full text-base rounded-lg border border-primary bg-primary/10"
            disabled={pending === "add"}
            onClick={() => void addFact()}
          >
            {pending === "add" ? "Adding…" : "Add"}
          </button>
        </div>
      ) : null}
    </div>
  )
}