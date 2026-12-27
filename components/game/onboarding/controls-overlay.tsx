"use client"

import { useEffect, useId, useRef, useState } from "react"
import { controlsForScheme, type LearnControlScheme } from "@/lib/game/content/rules-glossary"
import styles from "./onboarding.module.css"

const SCHEMES: { id: LearnControlScheme; label: string }[] = [
  { id: "keyboard", label: "Keyboard" },
  { id: "gamepad", label: "Gamepad" },
  { id: "touch", label: "Touch" },
]

export function ControlsOverlay({ onClose }: { onClose: () => void }) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const [scheme, setScheme] = useState<LearnControlScheme>("keyboard")
  const rows = controlsForScheme(scheme)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="learn-controls-overlay"
        onClick={(event) => event.stopPropagation()}
      >
        <p className={styles.kicker}>Play</p>
        <h2 id={titleId} className={styles.title}>
          Controls
        </h2>
        <p className={styles.muted}>Keyboard, gamepad, and touch all reach the same actions.</p>
        <div className={styles.schemeRow} role="tablist" aria-label="Control scheme">
          {SCHEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              className={styles.ghost}
              aria-selected={scheme === item.id}
              onClick={() => setScheme(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <ul className={styles.entry}>
          {rows.map((row) => (
            <li key={row.action} className={styles.body}>
              <strong>{row.action}.</strong> {row.binding}
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <button ref={closeRef} type="button" className={styles.primary} onClick={onClose}>
            Close controls
          </button>
        </div>
      </div>
    </div>
  )
}
