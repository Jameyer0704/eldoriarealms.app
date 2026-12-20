"use client"

import { useReducedMotion } from "@/hooks/useReducedMotion"
import styles from "@/components/landing/engagement.module.css"

export function RomanceMilestoneCard({
  title,
  note,
  pulse = false,
}: {
  title: string
  note: string
  pulse?: boolean
}) {
  const reducedMotion = useReducedMotion()
  const pulseClass = pulse && !reducedMotion ? styles.milestonePulse : ""

  return (
    <article className={`${styles.milestone} ${pulseClass}`} aria-label="Relationship milestone">
      <h3 className={styles.milestoneTitle}>{title}</h3>
      <p className={styles.milestoneNote}>{note}</p>
    </article>
  )
}