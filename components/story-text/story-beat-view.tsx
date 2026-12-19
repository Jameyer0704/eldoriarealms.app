"use client"

import { useEffect, useMemo, useState } from "react"
import { parseStoryBeat, visiblePaceCount } from "@/lib/game/story-text"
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
  const [elapsedMs, setElapsedMs] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    setElapsedMs(0)
  }, [narration, streaming])

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    if (streaming || reducedMotion || blocks.length === 0) return
    const start = performance.now()
    let frame = 0
    const tick = () => {
      setElapsedMs(performance.now() - start)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [blocks.length, streaming, reducedMotion, narration])

  const visibleCount = visiblePaceCount({
    blockCount: blocks.length,
    streaming,
    reducedMotion,
    elapsedMs,
  })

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
          if (block.kind === "dialogue") {
            return (
              <div key={key} className={enterClass}>
                <StoryDialogue speaker={block.speaker} text={block.text} />
              </div>
            )
          }
          return (
            <div key={key} className={enterClass}>
              <StoryDetail summary={block.summary} body={block.body} />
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