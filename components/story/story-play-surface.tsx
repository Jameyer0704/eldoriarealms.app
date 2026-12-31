"use client"

import { useEffect, useMemo, useRef } from "react"
import { StoryComposer } from "@/components/composer/story-composer"
import { Filigree } from "@/components/hud/filigree"
import { GoldPill } from "@/components/hud/brass-pills"
import { LocationPlaque } from "@/components/hud/location-plaque"
import { PartyRail, type PartyRailMember } from "@/components/hud/party-rail"
import { PortraitBusts } from "@/components/hud/portrait-busts"
import { ChoiceCards } from "@/components/story/choice-cards"
import { RulesDrawer } from "@/components/story/rules-drawer"
import { sanitizeStoryText } from "@/components/story/sanitize-story"
import { StoryFeed } from "@/components/story/story-feed"
import { TurnCounter } from "@/components/story/turn-counter"
import { useTypewriter } from "@/components/story/use-typewriter"
import type {
  StoryChoice,
  StoryFeedEntry,
  StoryLock,
  StoryMode,
  TurnCount,
} from "@/components/story/types"
import styles from "@/components/story/story.module.css"
import { cn } from "@/lib/utils"
import "@/styles/eldoria-theme.css"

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
  playerName = "You",
  playerPortraitSrc,
  speakerRole,
  locationSubtitle,
  goldLabel,
  party,
  instantText = false,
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
  playerName?: string
  playerPortraitSrc?: string | null
  speakerRole?: string
  locationSubtitle?: string
  goldLabel?: string
  party?: PartyRailMember[]
  instantText?: boolean
}) {
  const reading = mode === "read"
  const showChoices = !reading && !streamingText && choices.length > 0
  const scrollRef = useRef<HTMLDivElement>(null)

  const latestNarration = useMemo(() => {
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      const entry = entries[i]
      if (entry?.kind === "narration") return entry
    }
    return null
  }, [entries])

  const spoken = sanitizeStoryText(streamingText || latestNarration?.text || "")
  const typedLine = useTypewriter(
    spoken,
    !instantText && !reading && !streamingText && Boolean(spoken),
  )
  const typed = streamingText ? spoken : typedLine
  const speaker = latestNarration?.speaker ?? null

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTop = node.scrollHeight
  }, [entries, streamingText, mode, showChoices])

  return (
    <div
      className={cn(styles.surface, "eldoria-theme", className)}
      data-testid="story-play-surface"
      data-mode={mode}
      data-eldoria-theme=""
    >
      <header className={styles.topbar}>
        <div className={styles.topbarCopy}>
          <LocationPlaque
            place={placeLabel ?? "Eldoria"}
            subtitle={locationSubtitle ?? undefined}
          />
          <p className={styles.place}>{placeLabel ?? "Eldoria"}</p>
          <TurnCounter turns={turns} />
        </div>
        <div className={styles.topActions}>
          {goldLabel ? <GoldPill label={goldLabel} /> : null}
          <RulesDrawer />
        </div>
      </header>

      {party && party.length > 0 ? (
        <div className={styles.partyDock}>
          <PartyRail members={party} />
        </div>
      ) : null}

      <div className={styles.scroll} ref={scrollRef}>
        {reading ? (
          <StoryFeed entries={entries} streamingText={streamingText} mode={mode} />
        ) : null}
      </div>

      {!reading ? (
        <div className={styles.dialogueStage}>
          <PortraitBusts
            speaker={
              speaker
                ? { name: speaker.name, portraitSrc: speaker.portraitSrc }
                : spoken
                  ? { name: "Narrator" }
                  : null
            }
            player={{ name: playerName, portraitSrc: playerPortraitSrc }}
          />
          <section className={styles.dialoguePlate} data-testid="dialogue-plate">
            <Filigree />
            <div className={styles.speakerHeader}>
              <div className={styles.speakerTitle}>{speaker?.name ?? "Eldoria"}</div>
              {speakerRole ? <div className={styles.speakerRole}>{speakerRole}</div> : null}
            </div>
            <p className={styles.dialogueText}>
              {typed}
              <span className={styles.caret} aria-hidden="true" />
            </p>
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
            <div className={styles.composerDock}>
              <StoryComposer onSend={onSend} busy={busy} lock={lock} disabled={Boolean(streamingText)} />
            </div>
          </section>
        </div>
      ) : (
        <p className={styles.readNote} role="status">
          Reading the full story. Return to play when you are ready.
        </p>
      )}
    </div>
  )
}
