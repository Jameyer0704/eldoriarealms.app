"use client"

import Image from "next/image"
import { useState } from "react"
import type { RomanceStage } from "@/lib/game/bonds"
import { StageChip } from "./stage-chip"
import { MeterChip } from "./meter-chip"
import styles from "./bonds.module.css"

function portraitSlug(npcId: string): string {
  return npcId.replace(/_/g, "-")
}

function monogramFor(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase()
  return `${parts[0]!.slice(0, 1)}${parts[parts.length - 1]!.slice(0, 1)}`.toUpperCase()
}

export interface BondCardSubject {
  id: string
  name: string
  role: string
  affection: number
  trust: number
  tension: number
  stage: RomanceStage
  romanceDeclined?: boolean
}

export function BondCard({
  subject,
  onOpen,
}: {
  subject: BondCardSubject
  onOpen: (id: string) => void
}) {
  const [portraitOk, setPortraitOk] = useState(true)
  const src = `/images/eldoria/portraits/portrait-${portraitSlug(subject.id)}-neutral.webp`
  return (
    <button
      type="button"
      className={styles.bondCard}
      onClick={() => onOpen(subject.id)}
      aria-label={`Open bond details for ${subject.name}`}
    >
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
            {monogramFor(subject.name)}
          </div>
        )}
        <div className={styles.nameBlock}>
          <p className={styles.name}>{subject.name}</p>
          <p className={styles.role}>{subject.role}</p>
        </div>
      </div>
      <div className={styles.chips}>
        <StageChip stage={subject.stage} romanceDeclined={subject.romanceDeclined} />
        <MeterChip kind="affinity" value={subject.affection} />
        <MeterChip kind="trust" value={subject.trust} />
        <MeterChip kind="tension" value={subject.tension} />
      </div>
    </button>
  )
}