"use client"

import { useState } from "react"
import tokens from "@/components/world/world-tokens.module.css"
import styles from "@/components/world/room-chrome.module.css"
import { MapLockIcon } from "@/components/explore/map/map-lock-icon"
import { cn } from "@/lib/utils"

export const LOCKED_EXIT_MESSAGE = "Not yet. Something still bars the way."

export type RoomExitChip = {
  id: string
  label: string
  locked?: boolean
  hidden?: boolean
  walkSuffix?: string
  waitUntil?: string
}

export type RoomExitChipsProps = {
  exits: RoomExitChip[]
  onExit?: (id: string) => void
  className?: string
}

function exitChipLabel(exit: RoomExitChip): string {
  const base = exit.label.slice(0, 22)
  if (exit.locked) return `${base} · locked`
  if (exit.waitUntil) return `Wait until ${exit.waitUntil}`
  const suffix = exit.walkSuffix ?? "a short walk"
  const line = `${base} · ${suffix}`
  return line.slice(0, 37)
}

export function RoomExitChips({ exits, onExit, className }: RoomExitChipsProps) {
  const [lockedMsg, setLockedMsg] = useState<string | null>(null)
  const visible = exits.filter((e) => !e.hidden)
  if (visible.length === 0) return null

  return (
    <section className={cn(tokens.shell, styles.chipSection, className)} aria-label="Ways out">
      <h3 className={styles.chipHeading}>Ways out</h3>
      <div className={styles.chipRow}>
        {visible.map((exit) => (
          <button
            key={exit.id}
            type="button"
            className={cn(styles.exitChip, exit.locked && styles.exitChipLocked)}
            onClick={() => {
              if (exit.locked) {
                setLockedMsg(LOCKED_EXIT_MESSAGE)
                return
              }
              setLockedMsg(null)
              onExit?.(exit.id)
            }}
          >
            {exit.locked ? (
              <span className={styles.exitLockedInner}>
                <MapLockIcon className={styles.exitLockIcon} />
                {exitChipLabel(exit)}
              </span>
            ) : (
              exitChipLabel(exit)
            )}
          </button>
        ))}
      </div>
      {lockedMsg ? (
        <p className={styles.lockInline} role="status">
          {lockedMsg}
        </p>
      ) : null}
    </section>
  )
}