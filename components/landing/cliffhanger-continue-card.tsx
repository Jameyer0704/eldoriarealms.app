"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import styles from "@/components/landing/engagement.module.css"
import heroMotion from "@/components/landing/landing-hero.module.css"

export function CliffhangerContinueCard({
  line,
  href,
  cta = "Continue",
}: {
  line: string
  href: string
  cta?: string
}) {
  const reducedMotion = useReducedMotion()
  const motionClass = reducedMotion ? heroMotion.plateReady : heroMotion.slideUpEnter

  return (
    <article className={`${styles.cliffhanger} ${motionClass}`} aria-label="Story cliffhanger">
      <div className={styles.cliffhangerRule} aria-hidden />
      <p className={styles.cliffhangerLine}>{line}</p>
      <Link href={href} className={styles.cliffhangerCta}>
        {cta}
        <ArrowRight size={18} aria-hidden />
      </Link>
    </article>
  )
}