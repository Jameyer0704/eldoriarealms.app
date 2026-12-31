"use client"

import { useEffect, useRef } from "react"
import { D20RollPill } from "@/components/story/d20-roll-pill"
import { NpcPortraitBadge } from "@/components/story/npc-portrait-badge"
import { parseStoryBlocks } from "@/components/story/parse-story"
import { sanitizePlayerAction, sanitizeStoryText } from "@/components/story/sanitize-story"
import type { StoryFeedEntry, StoryMode, StoryNarrationEntry } from "@/components/story/types"
import styles from "@/components/story/story.module.css"
import { cn } from "@/lib/utils"

export function StoryFeed({
  entries,
  streamingText = null,
  mode = "play",
  className,
  stickToLatest = true,
}: {
  entries: StoryFeedEntry[]
  streamingText?: string | null
  mode?: StoryMode
  className?: string
  stickToLatest?: boolean
}) {
  const streaming = sanitizeStoryText(streamingText ?? "")
  const feedRef = useRef<HTMLDivElement>(null)
  const visible = entries.filter((entry) => {
    const text = entry.kind === "player" ? sanitizePlayerAction(entry.text) : sanitizeStoryText(entry.text)
    return text.length > 0 || (entry.kind === "narration" && entry.roll)
  })

  useEffect(() => {
    const node = feedRef.current
    if (!node) return
    const parent = node.parentElement
    const scroller =
      node.scrollHeight > node.clientHeight + 4
        ? node
        : parent && parent.scrollHeight > parent.clientHeight + 4
          ? parent
          : node
    if (!stickToLatest) {
      scroller.scrollTop = 0
      return
    }
    scroller.scrollTop = scroller.scrollHeight
  }, [visible.length, streaming, stickToLatest])

  return (
    <div
      ref={feedRef}
      className={cn(styles.feed, className)}
      data-testid="story-feed"
      data-mode={mode}
      role="log"
      aria-live={streaming ? "polite" : "off"}
      aria-relevant="additions"
      aria-label={mode === "read" ? "Full story" : "Story"}
    >
      {visible.length === 0 && !streaming ? (
        <p className={styles.emptyStory}>The story will gather here as you play.</p>
      ) : null}
      {visible.map((entry) =>
        entry.kind === "player" ? (
          <PlayerAction key={entry.id} text={sanitizePlayerAction(entry.text)} />
        ) : (
          <NarrationBeat key={entry.id} entry={entry} />
        ),
      )}
      {streaming ? (
        <article className={styles.narration} data-story-kind="narration" data-streaming="true" data-testid="story-entry">
          <p className={styles.prose}>{streaming}</p>
          <span className={styles.caret} aria-hidden="true" />
        </article>
      ) : null}
    </div>
  )
}

function PlayerAction({ text }: { text: string }) {
  return (
    <article className={styles.playerAction} data-story-kind="player" data-testid="story-entry">
      <p className={styles.playerLabel}>You</p>
      <p className={styles.playerText}>{text}</p>
    </article>
  )
}

function NarrationBeat({ entry }: { entry: StoryNarrationEntry }) {
  const text = sanitizeStoryText(entry.text)
  const paragraphs = text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
  const spoken = parseStoryBlocks(text, entry.speaker).find(
    (block) => block.kind === "dialogue" && block.speaker,
  )?.speaker
  const leadSpeaker = entry.speaker ?? (spoken ? { name: spoken } : null)

  return (
    <article className={styles.narration} data-story-kind="narration" data-testid="story-entry">
      {leadSpeaker ? <NpcPortraitBadge speaker={leadSpeaker} /> : null}
      {paragraphs.map((paragraph, index) => {
        const quoted = /^[“"][\s\S]+[”"]$/.test(paragraph)
        return (
          <p
            key={`${entry.id}-p-${index}`}
            className={quoted ? styles.dialogueText : styles.prose}
          >
            {paragraph}
          </p>
        )
      })}
      {entry.roll ? <D20RollPill roll={entry.roll} /> : null}
    </article>
  )
}
