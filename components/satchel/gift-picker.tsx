"use client"

import { NpcPortrait } from "@/components/art/npc-portrait"
import { StageChip } from "@/components/bonds/stage-chip"
import { NO_ONE_TO_GIFT, type GiftRecipient } from "@/lib/game/gift-flow"
import type { RomanceStage } from "@/lib/game/bonds/types"
import styles from "./satchel.module.css"

export function GiftPicker({
  title,
  recipients,
  emptyMessage,
  onPick,
  onConfirm,
  selectedId,
  embedded,
}: {
  title: string
  recipients: readonly GiftRecipient[]
  emptyMessage?: string
  selectedId?: string
  onPick: (npcId: string) => void
  onConfirm: () => void
  /** When true, omit dialog shell (parent sheet supplies chrome). */
  embedded?: boolean
}) {
  const body = (
    <>
      {recipients.length === 0 ? (
        <p className={styles.pickerEmpty}>{emptyMessage ?? NO_ONE_TO_GIFT}</p>
      ) : (
        <>
          <div className={styles.pickerList}>
            {recipients.map((r) => (
              <button
                key={r.npcId}
                type="button"
                className={styles.pickerRow}
                aria-pressed={selectedId === r.npcId}
                onClick={() => onPick(r.npcId)}
              >
                <NpcPortrait name={r.name} npcSlug={r.npcId} shape="circle" size={44} />
                <span className={styles.pickerMeta}>
                  <span className={styles.pickerName}>{r.name}</span>
                  <StageChip stage={r.stage as RomanceStage} />
                </span>
              </button>
            ))}
          </div>
          <div className={styles.pickerActions}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={onConfirm}
              disabled={!selectedId}
            >
              Give
            </button>
          </div>
        </>
      )}
    </>
  )

  if (embedded) {
    return body
  }

  return (
    <div className={styles.sheet} role="dialog" aria-label={title}>
      <h4 className={styles.sheetTitle}>{title}</h4>
      {body}
    </div>
  )
}