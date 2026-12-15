"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight, Dices, RotateCcw } from "lucide-react"
import styles from "./tide-cover.module.css"
import Link from "next/link"
import {
  SAMPLE_TURN_PREVIEW,
  sampleChoiceById,
} from "@/lib/marketing/sample-chronicle"

export function SampleTurnPreview({
  onSelectScenario,
}: {
  onSelectScenario?: (scenarioId: string) => void
}) {
  const [chosenId, setChosenId] = useState<string | null>(null)
  const choice = sampleChoiceById(chosenId)

  const lastChoice = useRef<string | null>(null)
  const scene = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (chosenId) {
      lastChoice.current = chosenId
      scene.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true })
    } else if (lastChoice.current) {
      scene.current?.querySelector<HTMLButtonElement>(`[data-choice="${lastChoice.current}"]`)?.focus()
      lastChoice.current = null
    }
  }, [chosenId])

  return (
    <div className={`${styles.sample} overflow-x-hidden`}>
      <div className={styles.passage}>
        {/* Preview a turn in Eldoria */}
        <p className={styles.caption}>{SAMPLE_TURN_PREVIEW.kicker}</p>
        <h2>The empty stool</h2>
        <p>{SAMPLE_TURN_PREVIEW.scene}</p>
      </div>
      <div ref={scene} className={styles.play}>
        <p className={styles.caption}>{choice ? "The dice fall" : "What do you do?"}</p>
        <div aria-live="polite" aria-atomic="true">
          {choice ? (
            <div className={styles.outcome}>
              <p>
                <Dices size={19} aria-hidden />
                d20 · {choice.roll.natural} + {choice.roll.modifier} = {choice.roll.total} · Success
              </p>
              <p>{choice.outcome}</p>
              <button type="button" className="min-h-[44px]" onClick={() => setChosenId(null)}>
                <RotateCcw size={16} aria-hidden /> Try another choice
              </button>
            </div>
          ) : (
            SAMPLE_TURN_PREVIEW.choices.map((row) => (
              <button
                key={row.id}
                data-choice={row.id}
                type="button"
                className={styles.move}
                onClick={() => setChosenId(row.id)}
              >
                <span>{row.label}</span>
                {row.id === "bold"
                  ? "Take a lantern into the yard"
                  : row.id === "clever"
                    ? "Watch the door in the glass"
                    : "Ask Kael about the cider"}
              </button>
            ))
          )}
        </div>
        <Link
          href={`/?scenario=${SAMPLE_TURN_PREVIEW.scenarioId}`}
          className={styles.playLink}
          onClick={(event) => {
            if (!onSelectScenario || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onSelectScenario(SAMPLE_TURN_PREVIEW.scenarioId)
          }}
        >
          Play This Adventure Free <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
    </div>
  )
}
