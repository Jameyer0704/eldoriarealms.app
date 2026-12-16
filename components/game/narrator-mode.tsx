"use client"

import { useEffect, useId, useRef, useState } from "react"
import { setSessionContentMode } from "@/app/actions/game-actions"
import { contentModeErrorMessage } from "@/lib/ai/content-mode"
import { AgeVerificationModal, type AgeVerificationModalProps } from "./age-verification-modal"
import styles from "./narrator-mode.module.css"

type Props = {
  sessionId: string
  mature: boolean
  disabled: boolean
  onChange: (enabled: boolean) => void
  onBusy: (busy: boolean) => void
}

export function NarratorMode(props: Props) {
  return <CampaignMode key={props.sessionId} {...props} />
}

function CampaignMode({ sessionId, mature, disabled, onChange, onBusy }: Props) {
  const hint = useId()
  const [phase, setPhase] = useState<"idle" | "saving" | AgeVerificationModalProps>("idle")
  const [error, setError] = useState("")
  const active = useRef<(() => void) | null>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const busy = phase !== "idle"

  useEffect(() => () => active.current?.(), [])
  useEffect(() => {
    if (!busy && !disabled && trigger.current) {
      trigger.current.focus({ preventScroll: true })
      trigger.current = null
    }
  }, [busy, disabled])

  function choose(enabled: boolean, button: HTMLButtonElement) {
    if (active.current || disabled || enabled === mature) return
    trigger.current = button
    setError("")
    onBusy(true)

    // The age dialog can complete asynchronously, including after dismissal.
    // Bind it to this one explicit request, even if the parent rerenders.
    let saving = false
    function finish() {
      if (active.current !== finish) return
      active.current = null
      setPhase("idle")
      onBusy(false)
    }
    active.current = finish
    async function save() {
      if (active.current !== finish || saving) return
      saving = true
      setPhase("saving")
      try {
        const result = await setSessionContentMode(sessionId, enabled)
        if (active.current !== finish) return
        if (result.ok) onChange(enabled)
        else
          setError(contentModeErrorMessage(result.code) ?? "Couldn’t change the narrator setting.")
      } catch {
        if (active.current === finish)
          setError("Couldn’t confirm this change. Try again or reload to check the saved mode.")
      } finally {
        finish()
      }
    }

    if (!enabled) return void save()
    setPhase({
      open: true,
      onConfirm: () => void save(),
      onOpenChange: (open) => {
        if (!open && !saving) finish()
      },
    })
  }

  return (
    <div className={styles.mode}>
      <div
        role="group"
        aria-label="AI narrator mode"
        aria-describedby={hint}
        className={styles.picker}
      >
        {[false, true].map((enabled) => (
          <button
            key={String(enabled)}
            type="button"
            aria-pressed={enabled === mature}
            disabled={disabled || busy}
            onClick={(event) => choose(enabled, event.currentTarget)}
          >
            {enabled ? "Mature · 18+" : "PG-13"}
          </button>
        ))}
      </div>
      <span id={hint} className={styles.hint} role="status">
        {phase === "saving"
          ? "Saving narrator mode…"
          : "Mature allows adult romance and dark themes in AI narration."}
      </span>
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
      {typeof phase === "object" && <AgeVerificationModal {...phase} />}
    </div>
  )
}
