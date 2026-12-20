"use client"

import { useEffect, useRef } from "react"
import type { RomanceStage } from "@/lib/game/bonds"
import { CartoonPortraitFrame } from "./cartoon-portrait-frame"
import { portraitMoodFromMeters } from "./cartoon-portrait"
import { StageChip } from "./stage-chip"
import { MeterChip } from "./meter-chip"
import styles from "./bonds.module.css"

export interface NpcDetailData {
  id: string
  name: string
  role: string
  affection: number
  trust: number
  tension: number
  stage: RomanceStage
  romanceDeclined?: boolean
  remembered: string[]
  giftsReceived: string[]
}

export function NpcDetailSheet({
  data,
  onClose,
}: {
  data: NpcDetailData | null
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!data) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [data, onClose])

  useEffect(() => {
    if (!data || !sheetRef.current) return
    const sheet = sheetRef.current
    const focusable = sheet.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || focusable.length === 0) return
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
  }, [data])

  if (!data) return null
  const mood = portraitMoodFromMeters(data.affection, data.trust, data.tension)

  return (
    <>
      <button type="button" className={styles.sheetScrim} aria-label="Close bond details" onClick={onClose} />
      <div
        ref={sheetRef}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bond-sheet-title"
      >
        <div className={styles.sheetHandle} aria-hidden />
        <div className={styles.sheetHeader}>
          <div className={styles.nameBlock}>
            <p id="bond-sheet-title" className={styles.name}>
              {data.name}
            </p>
            <p className={styles.role}>{data.role}</p>
          </div>
          <button ref={closeRef} type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className={styles.detailPortraitWrap}>
          <CartoonPortraitFrame
            npcId={data.id}
            name={data.name}
            mood={mood}
            size={160}
            variant="detail"
          />
        </div>
        <div className={styles.chips}>
          <StageChip stage={data.stage} romanceDeclined={data.romanceDeclined} />
          <MeterChip kind="affinity" value={data.affection} />
          <MeterChip kind="trust" value={data.trust} />
          <MeterChip kind="tension" value={data.tension} />
        </div>
        <p className={styles.sectionTitle}>Remembered</p>
        <ul className={styles.memoryList}>
          {data.remembered.length === 0 ? (
            <li className={styles.memoryItem}>Nothing pinned yet.</li>
          ) : (
            data.remembered.map((line) => (
              <li key={line} className={styles.memoryItem}>
                {line}
              </li>
            ))
          )}
        </ul>
        <p className={styles.sectionTitle}>Gifts</p>
        <ul className={styles.giftList}>
          {data.giftsReceived.length === 0 ? (
            <li className={styles.giftItem}>No gifts recorded yet.</li>
          ) : (
            data.giftsReceived.map((id) => (
              <li key={id} className={styles.giftItem}>
                {id.replace(/^i_/, "").replace(/_/g, " ")}
              </li>
            ))
          )}
        </ul>
      </div>
    </>
  )
}