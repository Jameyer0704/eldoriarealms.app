"use client"

import { useEffect, useMemo, useState } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { parseStoryBeat, visiblePaceCount } from "@/lib/game/story-text"
import { blockToPlain } from "@/lib/game/story-text/parse-beat"
import { storyBlockDelayMs } from "@/lib/game/story-text/pace"
import styles from "./story-text.module.css"
import { StoryChoiceDeck } from "./story-choice-deck"
import { StoryDialogue } from "./story-dialogue"
import { StoryParagraph } from "./story-paragraph"

export function StoryBeatView({
  narration,
  streaming = false,
  choices,
  choicesDisabled,
  onChoice,
  isLatest: _isLatest = true,
}: {
  narration: string
  streaming?: boolean
  choices?: string[]
  choicesDisabled?: boolean
  onChoice?: (choice: string) => void
  isLatest?: boolean
}) {
  const [elapsedMs, setElapsedMs] = useState(0)
  const reducedMotion = useReducedMotion()
  useEffect(() => {
    setElapsedMs(0)
  }, [narration, streaming])

  const blocks = useMemo(() => {
    return parseStoryBeat(narration).map((block) =>
      block.kind === "detail" ? ({ kind: "paragraph" as const, text: blockToPlain(block) }) : block,
    )
  }, [narration])

  const visibleCount = visiblePaceCount({
    blockCount: blocks.length,
    streaming,
    reducedMotion,
    elapsedMs,
  })

  useEffect(() => {
    if (streaming || reducedMotion || blocks.length <= 1) return
    const timers: number[] = []
    for (let index = 1; index < blocks.length; index += 1) {
      const delay = storyBlockDelayMs(index)
      timers.push(window.setTimeout(() => setElapsedMs(delay), delay))
    }
    return () => {
      for (const timer of timers) window.clearTimeout(timer)
    }
  }, [blocks.length, narration, reducedMotion, streaming])

  return (
    <div className={styles.beat}>
      <div className={styles.blocks}>
        {blocks.map((block, index) => {
          const show = index < visibleCount
          const enterClass = show ? styles.blockVisible : styles.blockEnter
          const key = `${block.kind}-${index}`
          if (block.kind === "paragraph") {
            return (
              <div key={key} className={enterClass}>
                <StoryParagraph text={block.text} />
              </div>
            )
          }
          return (
            <div key={key} className={enterClass}>
              <StoryDialogue speaker={block.speaker} text={block.text} />
            </div>
          )
        })}
      </div>
      {!streaming && choices && choices.length > 0 ? (
        <StoryChoiceDeck choices={choices} disabled={choicesDisabled} onChoice={onChoice} />
      ) : null}
    </div>
  )
}
