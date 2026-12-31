"use client"

import { STORY_PATH_LABEL } from "@/components/story/choice-paths"
import { sanitizeStoryText } from "@/components/story/sanitize-story"
import type { StoryChoice } from "@/components/story/types"
import styles from "@/components/story/story.module.css"

export function ChoiceCards({
  choices,
  onSelect,
  disabled = false,
}: {
  choices: StoryChoice[]
  onSelect: (choice: StoryChoice) => void
  disabled?: boolean
}) {
  const visible = choices
    .map((choice) => ({ ...choice, text: sanitizeStoryText(choice.text) }))
    .filter((choice) => choice.text.length > 0)
    .slice(0, 3)

  if (visible.length === 0) return null

  return (
    <section className={styles.choices} aria-label="Choose your path">
      <h2 className={styles.choicesHeading}>What do you do?</h2>
      <ul className={styles.choiceList}>
        {visible.map((choice, index) => {
          const tag = choice.tag ?? STORY_PATH_LABEL[choice.path]
          return (
            <li key={`${choice.path}-${choice.text}`}>
              <button
                type="button"
                className={styles.choiceCard}
                data-testid={`choice-chip-${index + 1}`}
                data-choice-card="story-choice-card"
                data-path={choice.path}
                disabled={disabled}
                aria-label={`${STORY_PATH_LABEL[choice.path]}: ${choice.text}`}
                onClick={() => onSelect(choice)}
              >
                <span className={styles.choiceNum} aria-hidden>
                  <span>{index + 1}</span>
                </span>
                <span className={styles.choiceText}>{choice.text}</span>
                <span className={styles.choicePath} data-tag={choice.path}>
                  {tag}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
