"use client"

import { Moon } from "lucide-react"
import { useEffect, useRef } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import styles from "@/components/landing/engagement.module.css"
import heroMotion from "@/components/landing/landing-hero.module.css"

export function DailyStreakChip({
  streak,
  continuesToday,
}: {
  streak: number
  continuesToday: boolean
}) {
  const reducedMotion = useReducedMotion()
  const chipRef = useRef<HTMLSpanElement>(null)
  const prevStreak = useRef(streak)

  useEffect(() => {
    if (reducedMotion || streak <= prevStreak.current || !chipRef.current) {
      prevStreak.current = streak
      return
    }
    chipRef.current.classList.remove(heroMotion.streakPop)
    void chipRef.current.offsetWidth
    chipRef.current.classList.add(heroMotion.streakPop)
    prevStreak.current = streak
  }, [streak, reducedMotion])

  if (streak < 1) return null

  return (
    <span
      ref={chipRef}
      className={styles.dailyChip}
      title={continuesToday ? `Day ${streak} in Eldoria` : `${streak}-day streak`}
    >
      <span className={styles.dailyChipLabel}>Daily</span>
      <Moon size={14} aria-hidden className={styles.dailyChipMoon} />
      <span className={styles.dailyChipStreak}>{streak}</span>
      <span className="sr-only">
        {continuesToday ? `Day ${streak} streak active today` : `${streak} day streak`}
      </span>
    </span>
  )
}