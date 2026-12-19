"use client"

import { useState } from "react"
import type { QuestJournalCardView } from "@/lib/game/adventure-journal"
import styles from "./journal.module.css"

export function QuestCard({
  card,
  onTrack,
}: {
  card: QuestJournalCardView
  onTrack?: (questId: string) => void
}) {
  const [showSteps, setShowSteps] = useState(false)
  return (
    <article className={styles.card}>
      <h4 className={styles.cardTitle}>
        {card.title}
        {card.tracked ? <span className={styles.trackedPin}>Following</span> : null}
      </h4>
      {card.status === "active" && (
        <>
          <p className={styles.cardLine}>Now: {card.currentJournalText}</p>
          {card.whereLabel ? (
            <p className={styles.cardLine}>Where: {card.whereLabel}</p>
          ) : null}
          {card.withName ? (
            <p className={styles.cardLine}>With {card.withName}</p>
          ) : null}
        </>
      )}
      <p className={styles.progress}>
        {card.doneCount} of {card.totalSteps} steps
      </p>
      {card.steps.some((s) => s.branchChoice) &&
        card.steps.map((s) =>
          s.branchChoice ? (
            <p key={s.id} className={styles.branchNote}>
              You chose: {s.branchChoice}
            </p>
          ) : null,
        )}
      <button
        type="button"
        className={styles.stepsToggle}
        onClick={() => setShowSteps((v) => !v)}
      >
        {showSteps ? "Hide steps" : "Show steps"}
      </button>
      {showSteps ? (
        <ul className={styles.stepList}>
          {card.steps.map((step) => (
            <li key={step.id} className={styles.stepItem} data-state={step.state}>
              {step.state === "done" ? "Done · " : step.state === "now" ? "Now · " : ""}
              {step.journalText}
            </li>
          ))}
        </ul>
      ) : null}
      {onTrack && card.status === "active" ? (
        <button
          type="button"
          className={styles.trackBtn}
          onClick={() => onTrack(card.questId)}
        >
          {card.tracked ? "Following" : "Follow this quest"}
        </button>
      ) : null}
    </article>
  )
}