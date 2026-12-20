"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { parseStoryBeat, visiblePaceCount } from "@/lib/game/story-text"
import { blockToPlain } from "@/lib/game/story-text/parse-beat"
import { STORY_STEP_MS } from "@/lib/game/story-text/pace"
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
  const [elapsedMs, setElapsedMs] = useState(0)
  const [expandLatestDetail, setExpandLatestDetail] = useState(false)
  const beatRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    setElapsedMs(0)
  }, [narration, streaming])

  useEffect(() => {
    const page = beatRef.current?.closest(".story-narration-page")
    if (!page?.parentElement) {
      setExpandLatestDetail(false)
      return
    }
    const pages = page.parentElement.querySelectorAll(".story-narration-page")
    setExpandLatestDetail(page === pages[pages.length - 1])
  }, [narration])

  const blocks = useMemo(() => {
    const parsed = parseStoryBeat(narration)
    if (!expandLatestDetail) return parsed
    return parsed.map((block) =>
      block.kind === "detail" ? ({ kind: "paragraph" as const, text: blockToPlain(block) }) : block,
    )
  }, [narration, expandLatestDetail])

  const visibleCount = visiblePaceCount({
    blockCount: blocks.length,
    streaming,
    reducedMotion,
    elapsedMs,
  })

  useEffect(() => {
    if (visibleCount >= blocks.length) return
    const timer = window.setTimeout(() => setElapsedMs((ms) => ms + STORY_STEP_MS), STORY_STEP_MS)
    return () => window.clearTimeout(timer)
  }, [blocks.length, narration, visibleCount])

  return (
    <div ref={beatRef} className={styles.beat}>
      <div className={styles.blocks}>
        {blocks.map((block, index) => {
          const show = index < visibleCount
          const enterClass = show ? styles.blockVisible : styles.blockEnter
          const key = `${block.kind}-${index}`
          const lastDetailIndex = blocks.reduce(
            (last, row, i) => (row.kind === "detail" ? i : last),
            -1,
          )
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
              <StoryDetail
                summary={block.summary}
                body={block.body}
                defaultOpen={expandLatestDetail && index === lastDetailIndex}
              />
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
