"use client"

import { useEffect, useId, useRef, type ReactNode } from "react"
import { createPortal } from "react-dom"
import styles from "./satchel.module.css"

export function SatchelSheet({
  open,
  title,
  onClose,
  children,
  layer = "base",
  showHeading = true,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  layer?: "base" | "upper"
  showHeading?: boolean
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const focusable = panelRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    focusable?.focus()
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open || typeof document === "undefined") return null

  return createPortal(
    <div
      className={`${styles.sheetOverlay} ${layer === "upper" ? styles.sheetOverlayUpper : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`${styles.sheetPanel} ${layer === "upper" ? styles.sheetPanelUpper : ""}`}
      >
        <div className={styles.sheet}>
          <button type="button" className={styles.sheetClose} onClick={onClose}>
            Close
          </button>
          {showHeading ? (
            <h4 id={titleId} className={styles.sheetTitle}>
              {title}
            </h4>
          ) : (
            <h4 id={titleId} className={styles.srOnly}>
              {title}
            </h4>
          )}
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}