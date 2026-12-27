"use client"

import { CheckCircle2, Circle } from "lucide-react"
import { lookupQuest } from "@/lib/content/quests"
import { journalPinView } from "@/lib/game/quests/journal-pin"
import { questDefById } from "@/lib/game/quests/authored"
import { readQuestProgress } from "@/lib/game/quests/progress"
import type { StoryMemory } from "@/lib/game/story-memory"
import { cn } from "@/lib/utils"
import styles from "@/components/hud/reader-ledger.module.css"

export function QuestSheet({ memory }: { memory: StoryMemory | null }) {
  const pin = journalPinView(memory)
  const engineQuest = pin.questId ? questDefById(pin.questId) : undefined
  const libraryQuest = memory?.activeQuestId ? lookupQuest(memory.activeQuestId) : undefined
  const progress = pin.questId
    ? readQuestProgress(memory).find((row) => row.questId === pin.questId)
    : undefined

  if (engineQuest) {
    const done = new Set(progress?.doneStepIds ?? [])
    const count = engineQuest.steps.filter((step) => done.has(step.id)).length
    const next = engineQuest.steps.find((step) => !done.has(step.id))
    return (
      <section className={styles.ledger}>
        <div className={styles.heading}>
          <span className={styles.kicker}>Pinned quest</span>
          <span className={styles.gold} role="status">
            {count} of {engineQuest.steps.length} done
          </span>
          <h3 className="w-full">{engineQuest.title}</h3>
        </div>
        <p className={styles.intro}>{engineQuest.summary}</p>
        <ol className="mt-2">
          {engineQuest.steps.map((step) => {
            const isDone = done.has(step.id)
            const current = next?.id === step.id
            return (
              <li
                key={step.id}
                aria-current={current ? "step" : undefined}
                data-done={isDone}
                className={cn(styles.objective, "min-h-11", isDone && "quest-done")}
              >
                {isDone ? <CheckCircle2 size={16} aria-hidden /> : <Circle size={16} aria-hidden />}
                <div>
                  {isDone && <span className="sr-only">Done </span>}
                  {current && <div className={styles.kicker}>Next</div>}
                  {step.journalText}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
    )
  }

  const quest = libraryQuest
  if (!quest) {
    return (
      <section className={styles.ledger}>
        <div className={styles.heading}>
          <h3>Pinned quest</h3>
        </div>
        <p className={styles.intro}>
          {pin.questId || memory?.activeQuestId ? "This quest is unavailable." : "No quest pinned."}{" "}
          Open Story to see your journal.
        </p>
      </section>
    )
  }

  const done = new Set(memory?.doneObjectiveIds ?? [])
  const count = quest.objectives.filter((objective) => done.has(objective.id)).length
  const next = quest.objectives.find((objective) => !done.has(objective.id))

  return (
    <section className={styles.ledger}>
      <div className={styles.heading}>
        <span className={styles.kicker}>Pinned quest</span>
        <span className={styles.gold} role="status">
          {count} of {quest.objectives.length} done
        </span>
        <h3 className="w-full">{quest.name}</h3>
      </div>
      <p className={styles.intro}>{quest.sensory}</p>
      <ol className="mt-2">
        {quest.objectives.map((objective) => {
          const isDone = done.has(objective.id)
          const current = next?.id === objective.id
          return (
            <li
              key={objective.id}
              aria-current={current ? "step" : undefined}
              data-done={isDone}
              className={cn(styles.objective, "min-h-11", isDone && "quest-done")}
            >
              {isDone ? <CheckCircle2 size={16} aria-hidden /> : <Circle size={16} aria-hidden />}
              <div>
                {isDone && <span className="sr-only">Done </span>}
                {current && <div className={styles.kicker}>Next</div>}
                {objective.text}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
