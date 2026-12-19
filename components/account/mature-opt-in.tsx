"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { setMatureOptIn } from "@/app/actions/mature-opt-in-actions"
import { MATURE_ATTESTATION_CHECKBOX_TEXT } from "@/lib/mature/attestation-copy"
import styles from "@/components/account/mature-opt-in.module.css"
import { toast } from "sonner"

export function MatureOptInControl({
  enabled,
  adult,
}: {
  enabled: boolean
  adult: boolean
}) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!adult) return null

  const handleDisable = async () => {
    setBusy(true)
    try {
      const result = await setMatureOptIn(false)
      if (!result.ok) {
        toast.error(result.code)
        return
      }
      toast.success("Mature Mode turned off")
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  const handleEnable = async () => {
    if (!checked) return
    setBusy(true)
    try {
      const result = await setMatureOptIn(true, true)
      if (!result.ok) {
        toast.error(result.code)
        return
      }
      toast.success("Mature Mode is on")
      setModalOpen(false)
      setChecked(false)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`${styles.section} overflow-x-hidden`}>
      <div className={styles.row}>
        <div className="min-w-0">
          <h3 className="font-display text-sm tracking-wide">Mature Mode (18+)</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Off by default. Adds open-door romance and graphic fight scenes for adults 18+.
          </p>
          <p className="text-sm mt-1">
            Status: <strong>{enabled ? "On" : "Off"}</strong>
          </p>
        </div>
        {enabled ? (
          <button
            type="button"
            className={styles.toggleBtn}
            disabled={busy}
            onClick={handleDisable}
          >
            Turn off Mature Mode
          </button>
        ) : (
          <button
            type="button"
            className={styles.toggleBtn}
            disabled={busy}
            onClick={() => setModalOpen(true)}
          >
            Turn on…
          </button>
        )}
      </div>

      {modalOpen ? (
        <div className={styles.modalBackdrop} role="presentation" onClick={() => setModalOpen(false)}>
          <div
            className={styles.modal}
            role="dialog"
            aria-labelledby="mature-opt-in-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="mature-opt-in-title" className="font-display text-lg">
              Turn on Mature Mode?
            </h2>
            <p className="text-sm text-muted-foreground mt-2">
              Mature Mode can include explicit sexual scenes and graphic combat violence between fictional,
              consenting adults. It is for adults 18 and older.
            </p>
            <label className={`${styles.checkboxRow} mt-4 text-sm`}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              <span>{MATURE_ATTESTATION_CHECKBOX_TEXT}</span>
            </label>
            <p className="text-xs text-muted-foreground mt-2">
              See the <Link href="/content-policy" className="underline">Content Policy</Link>.
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.toggleBtn}
                disabled={busy || !checked}
                onClick={handleEnable}
              >
                Turn on Mature Mode
              </button>
              <button
                type="button"
                className={styles.toggleBtn}
                disabled={busy}
                onClick={() => {
                  setModalOpen(false)
                  setChecked(false)
                }}
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}