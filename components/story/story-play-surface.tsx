"use client"

import { useEffect, useRef } from "react"
import { StoryComposer } from "@/components/composer/story-composer"
import { ChoiceCards } from "@/components/story/choice-cards"
import { RulesDrawer } from "@/components/story/rules-drawer"
import { StoryFeed } from "@/components/story/story-feed"
import { TurnCounter } from "@/components/story/turn-counter"
import type {
  StoryChoice,
  StoryFeedEntry,
  StoryLock,
  StoryMode,
  TurnCount,
} from "@/components/story/types"
import styles from "@/components/story/story.module.css"
import { cn } from "@/lib/utils"

export function StoryPlaySurface({
  entries,
  choices = [],
  turns,
  streamingText = null,
  mode = "play",
  busy = false,
  lock = null,
  placeLabel,
  onSend,
  onChoice,
  className,
}: {
  entries: StoryFeedEntry[]
  choices?: StoryChoice[]
  turns: TurnCount
  streamingText?: string | null
  mode?: StoryMode
  busy?: boolean
  lock?: StoryLock | null
  placeLabel?: string
  onSend: (text: string) => void | Promise<void>
  onChoice?: (choice: StoryChoice) => void
  className?: string
}) {
  const reading = mode === "read"
  const showChoices = !reading && !streamingText && choices.length > 0
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTop = node.scrollHeight
  }, [entries, streamingText, mode, showChoices])

  return (
    <div className={cn(styles.surface, className)} data-testid="story-play-surface" data-mode={mode}>
      <header className={styles.topbar}>
        <div className={styles.topbarCopy}>
          <p className={styles.place}>{placeLabel ?? "Eldoria"}</p>
          <TurnCounter turns={turns} />
        </div>
        <RulesDrawer />
      </header>
      <div className={styles.scroll} ref={scrollRef}>
        <StoryFeed entries={entries} streamingText={streamingText} mode={mode} />
      </div>
      {showChoices ? (
        <div className={styles.choiceDock}>
          <ChoiceCards
            choices={choices}
            disabled={busy || Boolean(lock)}
            onSelect={(choice) => {
              if (onChoice) onChoice(choice)
              else void onSend(choice.text)
            }}
          />
        </div>
      ) : null}
      {reading ? (
        <p className={styles.readNote} role="status">
          Reading the full story. Return to play when you are ready.
        </p>
      ) : (
        <div className={styles.composerDock}>
          <StoryComposer onSend={onSend} busy={busy} lock={lock} disabled={Boolean(streamingText)} />
        </div>
      )}
    </div>
  )
}
