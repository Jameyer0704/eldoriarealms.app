"use client"

import { useEffect, useRef, type ReactNode } from "react"
import styles from "./shell.module.css"

export function GlassBottomSheet({
  open,
  titleId,
  onClose,
  children,
  desktopRail,
}: {
  open: boolean
  titleId?: string
  onClose: () => void
  children: ReactNode
  /** Mirrored in the lg+ right rail when provided. */
  desktopRail?: ReactNode
}) {
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open || !sheetRef.current) return
    const sheet = sheetRef.current
    const focusable = sheet.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    first?.focus()
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || focusable.length === 0) return
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    sheet.addEventListener("keydown", trap)
    return () => sheet.removeEventListener("keydown", trap)
  }, [open])

  return (
    <>
      {desktopRail ? (
        <aside className={styles.railPanel} aria-hidden={!open}>
          {open ? desktopRail : null}
        </aside>
      ) : null}
      {open ? (
        <>
          <button
            type="button"
            className={styles.glassSheetScrim}
            aria-label="Close panel"
            onClick={onClose}
          />
          <div
            ref={sheetRef}
            className={styles.glassSheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <div className={styles.glassSheetHandle} aria-hidden />
            {children}
          </div>
        </>
      ) : null}
    </>
  )
}