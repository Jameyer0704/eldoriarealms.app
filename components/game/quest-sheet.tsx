"use client"

import { CheckCircle2, Circle } from "lucide-react"
import { lookupQuest } from "@/lib/content/quests"
import type { StoryMemory } from "@/lib/game/story-memory"
import { cn } from "@/lib/utils"
import styles from "@/components/hud/reader-ledger.module.css"

export function QuestSheet({ memory }: { memory: StoryMemory | null }) {
  const quest = memory?.activeQuestId ? lookupQuest(memory.activeQuestId) : undefined
  if (!quest) {
    return (
      <section className={styles.ledger}>
        <div className={styles.heading}>
          <h3>Pinned quest</h3>
        </div>
        <p className={styles.intro}>
          {memory?.activeQuestId ? "This quest is unavailable." : "No quest pinned."} Open Story to
          see your journal.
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
