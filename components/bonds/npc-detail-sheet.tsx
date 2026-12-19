"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import type { RomanceStage } from "@/lib/game/bonds"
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

function portraitSlug(npcId: string): string {
  return npcId.replace(/_/g, "-")
}

function monogramFor(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase()
  return `${parts[0]!.slice(0, 1)}${parts[parts.length - 1]!.slice(0, 1)}`.toUpperCase()
}

export function NpcDetailSheet({
  data,
  onClose,
}: {
  data: NpcDetailData | null
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [portraitOk, setPortraitOk] = useState(true)

  useEffect(() => {
    if (!data) return
    setPortraitOk(true)
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [data, onClose])

  if (!data) return null
  const src = `/images/eldoria/portraits/portrait-${portraitSlug(data.id)}-neutral.webp`

  return (
    <>
      <button type="button" className={styles.sheetScrim} aria-label="Close bond details" onClick={onClose} />
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="bond-sheet-title">
        <div className={styles.sheetHeader}>
          <div className={styles.cardHeader}>
            {portraitOk ? (
              <Image
                src={src}
                alt=""
                width={64}
                height={64}
                className={styles.portrait}
                onError={() => setPortraitOk(false)}
              />
            ) : (
              <div className={`${styles.portrait} ${styles.monogram}`} aria-hidden>
                {monogramFor(data.name)}
              </div>
            )}
            <div className={styles.nameBlock}>
              <p id="bond-sheet-title" className={styles.name}>
                {data.name}
              </p>
              <p className={styles.role}>{data.role}</p>
            </div>
          </div>
          <button ref={closeRef} type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ×
          </button>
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