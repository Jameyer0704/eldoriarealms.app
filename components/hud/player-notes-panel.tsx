"use client"

import { useState } from "react"
import { toast } from "sonner"
import { savePlayerNotesAction } from "@/app/actions/notes-actions"

export function PlayerNotesPanel({
  notes,
  sessionId,
  canEdit,
  onChange,
}: {
  notes: string
  sessionId?: string
  canEdit: boolean
  onChange?: (notes: string | null) => void
}) {
  const [draft, setDraft] = useState(notes)
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle")

  if (!canEdit) return null

  const save = async () => {
    if (!sessionId || status === "saving") return
    setStatus("saving")
    try {
      const result = await savePlayerNotesAction(sessionId, draft)
      if (!result.ok) {
        const copy =
          result.code === "FORBIDDEN"
            ? "Only the adventure owner can edit these notes."
            : result.code === "RATE"
              ? "Too many changes. Try again in a minute."
              : result.code === "NOT_FOUND"
                ? "This adventure is no longer available."
                : "Could not save those notes."
        toast.error(copy)
        setStatus("idle")
        return
      }
      setDraft(result.playerNotes ?? "")
      setStatus("saved")
      onChange?.(result.playerNotes)
    } catch {
      toast.message("Could not save those notes.")
      setStatus("idle")
    }
  }

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden space-y-2 border-t border-border px-3 py-3">
      <p className="text-sm font-medium">Your notes</p>
      <p className="text-xs text-muted-foreground break-words">
        Only you can read these. The narrator never sees them.
      </p>
      <label className="block min-w-0">
        <span className="sr-only">Your notes</span>
        <textarea
          value={draft}
          maxLength={2000}
          onChange={(event) => {
            setDraft(event.target.value)
            setStatus("idle")
          }}
          className="text-base min-h-32 w-full min-w-0 max-w-full rounded-md border border-border bg-background p-2 break-words"
        />
      </label>
      <p className="text-xs text-muted-foreground tabular-nums">{draft.length}/2000</p>
      <button
        type="button"
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-border px-3 text-base"
        disabled={status === "saving" || !sessionId}
        onClick={() => void save()}
      >
        {status === "saving" ? "Saving…" : "Save"}
      </button>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {status === "saved" ? "Saved" : ""}
      </p>
    </div>
  )
}