"use client"

import type { RomanceStage } from "@/lib/game/bonds"
import { CartoonPortraitFrame } from "./cartoon-portrait-frame"
import { portraitMoodFromMeters } from "./cartoon-portrait"
import { StageChip } from "./stage-chip"
import { MeterChip } from "./meter-chip"
import styles from "./bonds.module.css"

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

function sparkPlusStage(stage: RomanceStage, romanceDeclined?: boolean): boolean {
  return (
    !romanceDeclined && (stage === "spark" || stage === "confidant" || stage === "beloved")
  )
}

export function BondCard({
  subject,
  onOpen,
}: {
  subject: BondCardSubject
  onOpen: (id: string) => void
}) {
  const mood = portraitMoodFromMeters(subject.affection, subject.trust, subject.tension)
  const sparkPlus = sparkPlusStage(subject.stage, subject.romanceDeclined)
  return (
    <button
      type="button"
      className={styles.bondCard}
      onClick={() => onOpen(subject.id)}
      aria-label={`Open bond details for ${subject.name}`}
    >
      <div className={styles.cardHeader}>
        <CartoonPortraitFrame
          npcId={subject.id}
          name={subject.name}
          mood={mood}
          size={56}
          sparkPlus={sparkPlus}
        />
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