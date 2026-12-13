"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { rewindLastTurn } from "@/app/actions/rewind-actions"

export function RewindLastTurnButton(props: {
  sessionId: string
  visible: boolean
  disabled: boolean
  onRewound: (removedEventIds: string[]) => Promise<void>
}) {
  const { sessionId, visible, disabled, onRewound } = props
  const [confirming, setConfirming] = useState(false)
  const [errorLine, setErrorLine] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!visible) return null

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden px-3 pt-2 shrink-0">
      {errorLine ? (
        <p className="text-xs text-destructive break-words text-center mb-2">{errorLine}</p>
      ) : null}
      {!confirming ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full text-sm"
          disabled={disabled || busy}
          onClick={() => {
            setErrorLine(null)
            setConfirming(true)
          }}
        >
          Rewind last turn
        </Button>
      ) : (
        <p className="space-y-2">
          <span className="block text-xs break-words text-muted-foreground text-center">
            Undo your last choice and the reply. This does not give a turn back.
          </span>
          <span className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                setErrorLine(null)
                try {
                  const result = await rewindLastTurn(sessionId)
                  if (result.ok) {
                    await onRewound(result.removedEventIds)
                    setConfirming(false)
                  } else {
                    const code = result.code
                    setErrorLine(
                      code === "NO_TURN"
                        ? "There isn't a turn to rewind yet."
                        : code === "NOT_SOLO"
                          ? "Rewind is only for a solo adventure."
                          : "This turn can't be rewound.",
                    )
                    setConfirming(false)
                  }
                } finally {
                  setBusy(false)
                }
              }}
            >
              Rewind
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => {
                setConfirming(false)
                setErrorLine(null)
              }}
            >
              Cancel
            </Button>
          </span>
        </p>
      )}
    </div>
  )
}