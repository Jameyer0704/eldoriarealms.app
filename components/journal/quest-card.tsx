"use client"

import { useState } from "react"
import { NpcPortrait } from "@/components/art/npc-portrait"
import type { QuestJournalCardView } from "@/lib/game/adventure-journal"
import { questDefById } from "@/lib/game/quests/authored"
import styles from "./journal.module.css"

function isDailyQuest(questId: string): boolean {
  return questId.startsWith("daily_") || questId.includes("_daily_")
}

export function QuestCard({
  card,
  onTrack,
}: {
  card: QuestJournalCardView
  onTrack?: (questId: string) => void
}) {
  const [showSteps, setShowSteps] = useState(false)
  const def = questDefById(card.questId)
  const romanceNpcId = def?.romanceNpcId
  const daily = isDailyQuest(card.questId)
  const progressPct =
    card.totalSteps > 0 ? Math.min(100, (card.doneCount / card.totalSteps) * 100) : 0

  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        <h4 className={styles.cardTitle}>
          {card.title}
          {card.tracked ? <span className={styles.trackedPin}>Following</span> : null}
        </h4>
        {daily ? <span className={styles.dailyChip}>Daily</span> : null}
      </div>
      {card.status === "active" && (
        <>
          <p className={styles.cardLine}>Now: {card.currentJournalText}</p>
          {card.whereLabel ? (
            <p className={styles.cardMeta}>Where: {card.whereLabel}</p>
          ) : null}
          {card.withName ? (
            <div className={styles.romanceRow}>
              {romanceNpcId ? (
                <NpcPortrait
                  name={card.withName}
                  npcSlug={romanceNpcId}
                  shape="circle"
                  size={28}
                />
              ) : null}
              <p className={styles.cardMeta}>With {card.withName}</p>
            </div>
          ) : null}
          {daily ? (
            <p className={styles.cardMeta}>Resets at the next harbor dawn.</p>
          ) : null}
        </>
      )}
      <div className={styles.progressRow}>
        <p className={styles.progressLabel}>
          {card.doneCount} of {card.totalSteps} steps
        </p>
        <div className={styles.progressTrack} aria-hidden>
          <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
        </div>
      </div>
      {card.steps.map((s) =>
        s.branchChoice ? (
          <p key={`branch-${s.id}`} className={styles.branchNote}>
            You chose: {s.branchChoice}
          </p>
        ) : null,
      )}
      <button
        type="button"
        className={styles.stepsToggle}
        onClick={() => setShowSteps((v) => !v)}
        aria-expanded={showSteps}
      >
        {showSteps ? "Hide steps" : "Show steps"}
      </button>
      {showSteps ? (
        <ul className={styles.stepList}>
          {card.steps.map((step) => (
            <li key={step.id} className={styles.stepItem} data-state={step.state}>
              <span className={styles.stepMark} aria-hidden>
                {step.state === "done" ? (
                  "✓"
                ) : step.state === "now" ? (
                  <span className={styles.stepDot} />
                ) : null}
              </span>
              <span>
                {step.state === "done" ? "Done · " : step.state === "now" ? "Now · " : ""}
                {step.journalText}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {onTrack && card.status === "active" ? (
        <button
          type="button"
          className={`${styles.trackBtn} ${card.tracked ? styles.trackBtnFollowing : ""}`}
          onClick={() => onTrack(card.questId)}
        >
          {card.tracked ? "Following" : "Follow this quest"}
        </button>
      ) : null}
    </article>
  )
}