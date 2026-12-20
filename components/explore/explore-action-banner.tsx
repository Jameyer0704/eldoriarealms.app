"use client"

import styles from "./explore.module.css"

export type ExploreActionBannerProps = {
  message: string
  tone?: "refused" | "hint" | "ok"
}

export function ExploreActionBanner({ message, tone = "hint" }: ExploreActionBannerProps) {
  if (!message) return null
  return (
    <div className={styles.actionBanner} data-tone={tone} role="status" aria-live="polite">
      {message}
    </div>
  )
}