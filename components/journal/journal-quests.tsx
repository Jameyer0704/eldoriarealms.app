"use client"

import { useMemo, useState } from "react"
import { usePathname } from "next/navigation"
import {
  buildQuestJournalView,
  type QuestJournalCardView,
} from "@/lib/game/adventure-journal"
import type { StoryMemory } from "@/lib/game/story-memory"
import { pinQuest, unpinQuest } from "@/lib/game/quests/journal-pin"
import { persistTrackedQuestAction } from "@/app/actions/quest-track-actions"
import { QuestCard } from "@/components/journal/quest-card"
import { QuestFilters, type QuestFilter } from "@/components/journal/quest-filters"
import { QuestNoteStack } from "@/components/journal/quest-note"
import { JournalEmpty } from "@/components/journal/journal-empty"
import type { QuestNotePayload } from "@/lib/game/quests/notes"
import styles from "./journal.module.css"

function emptyForFilter(filter: QuestFilter): string | null {
  switch (filter) {
    case "Romance":
      return "No romance has begun. Spend time with someone who catches your eye."
    case "Factions":
      return "No faction has asked for you yet."
    default:
      return null
  }
}

function Section({
  title,
  cards,
  onTrack,
}: {
  title: string
  cards: QuestJournalCardView[]
  onTrack?: (questId: string) => void
}) {
  if (!cards.length) return null
  return (
    <>
      <p className={styles.sectionTitle}>{title}</p>
      {cards.map((c) => (
        <QuestCard key={c.questId} card={c} onTrack={onTrack} />
      ))}
    </>
  )
}

export function JournalQuests({
  memory,
  questNotes,
  onDismissQuestNote,
}: {
  memory: StoryMemory | null
  questNotes?: readonly QuestNotePayload[]
  onDismissQuestNote?: (index: number) => void
}) {
  const pathname = usePathname()
  const [filter, setFilter] = useState<QuestFilter>("All")
  const [trackedOverride, setTrackedOverride] = useState<string | undefined>()
  const view = useMemo(() => buildQuestJournalView(memory), [memory])

  const trackedId = trackedOverride ?? view.trackedQuestId

  const cards = useMemo(() => {
    const allActive = [...view.main, ...view.romance, ...view.faction, ...view.world]
    switch (filter) {
      case "Main":
        return { active: view.main, completed: view.completed.filter((c) => c.kind === "main") }
      case "Romance":
        return { active: view.romance, completed: view.completed.filter((c) => c.kind === "romance") }
      case "Factions":
        return { active: view.faction, completed: view.completed.filter((c) => c.kind === "faction") }
      default:
        return { active: allActive, completed: view.completed }
    }
  }, [filter, view])

  const withTracked = (list: QuestJournalCardView[]) =>
    list.map((c) => ({ ...c, tracked: trackedId === c.questId }))

  const onTrack = (questId: string) => {
    const nextId = trackedId === questId ? undefined : questId
    setTrackedOverride(nextId ?? "")
    if (memory && typeof memory === "object") {
      Object.assign(memory, nextId ? pinQuest(memory, nextId) : unpinQuest(memory))
    }
    const sessionId = pathname?.split("/game/")[1]?.split("/")[0]
    if (sessionId && nextId) void persistTrackedQuestAction(sessionId, nextId)
  }

  const activeCards = withTracked(cards.active)
  const completedCards = withTracked(cards.completed)
  const emptyMsg =
    activeCards.length === 0 && completedCards.length === 0
      ? emptyForFilter(filter) ?? "No quests yet. Follow a lead and one will find you."
      : null

  return (
    <div className={styles.root}>
      {questNotes?.length ? (
        <QuestNoteStack notes={questNotes} onDismiss={onDismissQuestNote} />
      ) : null}
      <QuestFilters value={filter} onChange={setFilter} />
      {emptyMsg ? <JournalEmpty variant="quests" body={emptyMsg} /> : null}
      {filter === "All" && (
        <>
          <Section title="Main story" cards={withTracked(view.main)} onTrack={onTrack} />
          <Section title="Romances" cards={withTracked(view.romance)} onTrack={onTrack} />
          <Section title="Factions & the realm" cards={withTracked(view.faction)} onTrack={onTrack} />
          <Section title="Side quests" cards={withTracked(view.world)} onTrack={onTrack} />
        </>
      )}
      {filter !== "All" &&
        activeCards.map((c) => <QuestCard key={c.questId} card={c} onTrack={onTrack} />)}
      {completedCards.length > 0 ? (
        <>
          <p className={styles.sectionTitle}>Completed</p>
          {completedCards.map((c) => (
            <QuestCard key={c.questId} card={c} />
          ))}
        </>
      ) : filter !== "All" && activeCards.length > 0 ? null : filter === "All" &&
          view.completed.length === 0 ? (
        <JournalEmpty variant="quests" body="Nothing finished yet." />
      ) : null}
    </div>
  )
}
