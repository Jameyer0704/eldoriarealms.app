"use client"

import { NO_ONE_TO_GIFT, type GiftRecipient } from "@/lib/game/gift-flow"
import styles from "./satchel.module.css"

export function GiftPicker({
  title,
  recipients,
  emptyMessage,
  onPick,
  onConfirm,
  selectedId,
}: {
  title: string
  recipients: readonly GiftRecipient[]
  emptyMessage?: string
  selectedId?: string
  onPick: (npcId: string) => void
  onConfirm: () => void
}) {
  return (
    <div className={styles.sheet} role="dialog" aria-label={title}>
      <h4 className={styles.sheetTitle}>{title}</h4>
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
                <span className={styles.avatar} aria-hidden />
                <span>
                  <strong>{r.name}</strong>
                  <br />
                  <small>{r.stage}</small>
                </span>
              </button>
            ))}
          </div>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onConfirm} disabled={!selectedId}>
            Give
          </button>
        </>
      )}
    </div>
  )
}