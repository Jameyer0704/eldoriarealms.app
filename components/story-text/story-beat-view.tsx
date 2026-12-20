"use client"

import { useMemo } from "react"
import { parseStoryBeat } from "@/lib/game/story-text"
import { storyBlockDelayMs } from "@/lib/game/story-text/pace"
import styles from "./story-text.module.css"
import { StoryChoiceDeck } from "./story-choice-deck"
import { StoryDetail } from "./story-detail"
import { StoryDialogue } from "./story-dialogue"
import { StoryParagraph } from "./story-paragraph"

export function StoryBeatView({
  narration,
  streaming = false,
  choices,
  choicesDisabled,
  onChoice,
}: {
  narration: string
  streaming?: boolean
  choices?: string[]
  choicesDisabled?: boolean
  onChoice?: (choice: string) => void
}) {
  const blocks = useMemo(() => parseStoryBeat(narration), [narration])

  return (
    <div className={styles.beat}>
      <div className={styles.blocks} key={streaming ? "stream" : narration}>
        {blocks.map((block, index) => (
          <div
            key={`${block.kind}-${index}`}
            className={!streaming && index > 0 ? styles.blockEnter : undefined}
            style={{ animationDelay: `${storyBlockDelayMs(index)}ms` }}
          >
            {block.kind === "paragraph" ? (
              <StoryParagraph text={block.text} />
            ) : block.kind === "dialogue" ? (
              <StoryDialogue speaker={block.speaker} text={block.text} />
            ) : (
              <StoryDetail summary={block.summary} body={block.body} />
            )}
          </div>
        ))}
      </div>
      {!streaming && choices && choices.length > 0 ? (
        <StoryChoiceDeck choices={choices} disabled={choicesDisabled} onChoice={onChoice} />
      ) : null}
    </div>
  )
}