"use client"

import { ReplyControls } from "@/components/game/command-form"
import type { ChoiceStake } from "@/lib/game/dm-choices"
import { ensurePlayableChoices, parseStakedChoice, stakeDisplayLabel } from "@/lib/game/dm-choices"
import styles from "./story-text.module.css"

function stakeClass(stake: ChoiceStake | null): string {
  if (stake === "risk") return styles.stakeRisk!
  if (stake === "heart") return styles.stakeHeart!
  if (stake === "wit") return styles.stakeWit!
  return styles.stakeUntagged!
}

export function StoryChoiceDeck({
  choices,
  onChoice,
  disabled,
}: {
  choices: string[]
  onChoice?: (choice: string) => void
  disabled?: boolean
}) {
  const displayChoices = ensurePlayableChoices(choices)
  if (displayChoices.length === 0) return null

  const buttons = displayChoices.map((choice, index) => {
    const { text, stake } = parseStakedChoice(choice, index)
    const ariaLabel = stake !== null ? `${stakeDisplayLabel(stake)}: ${text}` : text
    return (
      <li key={`${choice}-${index}`}>
        <button
          type="button"
          data-reply={text}
          disabled={disabled}
          aria-label={ariaLabel}
          className={`${styles.choiceButton} ${stakeClass(stake)}`}
          onClick={() => onChoice?.(choice)}
        >
          {stake !== null ? (
            <span className={styles.stakeLabel}>{stakeDisplayLabel(stake)}</span>
          ) : null}
          <span className={styles.choiceText}>{text}</span>
        </button>
      </li>
    )
  })

  return (
    <section className={styles.choices} aria-label="Story choices">
      <p className={styles.choicesHeading}>What do you do?</p>
      <ReplyControls disabled={disabled}>
        <ul className={styles.choiceList}>{buttons.slice(0, 3)}</ul>
        {buttons.length > 3 ? (
          <details className={styles.moreChoices}>
            <summary className={styles.moreSummary}>More choices</summary>
            <ul className={styles.choiceList}>{buttons.slice(3)}</ul>
          </details>
        ) : null}
      </ReplyControls>
    </section>
  )
}