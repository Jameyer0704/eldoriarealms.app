"use client"

import type { GameEvent, DiceRoll, Player } from "@/lib/types"
import { characterMetaFromConditions } from "@/lib/game/character-meta"
import { formatAppearanceSummary } from "@/lib/game/appearance"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { Sparkles, User, Swords, Dice6, Info, Star, Coins, Volume2, VolumeX, Loader2 } from "lucide-react"
import { forwardRef, useState, useCallback, useMemo, useEffect, useRef } from "react"
import { computeReadingProgress } from "@/lib/game/reading-progress"
import { ReadingProgressBar } from "@/components/game/reading-progress-bar"
import { decodeNarrationMessage, playableNarration } from "@/lib/game/dm-choices"
import { formatPlainDiceSummary } from "@/lib/game/dice-summary"
import type { ReactNode } from "react"
import { SceneImage } from "@/components/scene-image"
import { SceneHeaderArt } from "@/components/game/scene-header-art"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { detectSpeakingNpcName, npcAssetKeyFromName, regionSlugFromLocation } from "@/lib/game/scene-location"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import { NpcPortrait } from "@/components/art/npc-portrait"
import { npcDefinitionByName } from "@/lib/world/npc-cast"
import { useTTS } from "@/hooks/useTTS"
import { LootReveal } from "@/components/motion/loot-reveal"
import { NarrationLayout } from "@/components/hud/narration-layout"
import { NarrationSkeleton } from "@/components/hud/narration-skeleton"
import { CelebrationBurst } from "@/components/motion/celebration-burst"
import { AffectionPulse } from "@/components/motion/affection-pulse"
import { CaptureKeepsakeButton } from "@/components/game/capture-keepsake-button"
import { ShareKeepsakeButton } from "@/components/game/share-keepsake-button"
import { keepsakeQuote } from "@/lib/game/keepsake-card"
import { sceneArtKeyFromLocation } from "@/lib/game/scene-location"
import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import { StoryBookmarkButton } from "@/components/hud/story-bookmark-button"
import { ReadAloudButton } from "@/components/hud/read-aloud-button"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import { TurnReactionBar } from "@/components/hud/turn-reaction-bar"
import { StoryMomentShare } from "@/components/game/story-moment-share"
import { ShareMomentButton } from "@/components/share/share-moment-button"
import { TURN_REACTION_LABELS, type TurnReactionKey, type TurnReactions } from "@/lib/game/turn-reactions"
import type { ReaderFontSize, ReaderLineComfort } from "@/lib/game/reader-preferences"
import { narrationTurnNumbers } from "@/lib/game/narration-index"
import { narrationBeatTitle } from "@/lib/game/narration-byline"
import { splitPlayerActionMessage } from "@/lib/game/player-action-line"

interface NarrationPanelProps {
  events: GameEvent[]
  isLoading?: boolean
  streamingText?: string | null
  className?: string
  enableVoice?: boolean
  enableImages?: boolean
  characterLook?: string
  currentPlayer?: Player | null
  sceneLocation?: string | null
  hasLivingScene?: boolean
  sessionId?: string
  bookmarks?: StoryBookmark[]
  onBookmarksChange?: (bookmarks: StoryBookmark[]) => void
  onChoiceSelect?: (choice: string) => void
  choices?: string[]
  highlightedMessageId?: string | null
  canReact?: boolean
  turnReactions?: TurnReactions
  onTurnReactionsChange?: (reactions: TurnReactions | undefined) => void
  allowStoryShare?: boolean
  canPublishShareMoment?: boolean
  campaignTitle?: string
  worldName?: string
  bondLine?: string | null
}

const EVENT_CONFIG: Record<string, { icon: typeof Sparkles; bgColor: string; borderColor: string; label: string }> = {
  narration: {
    icon: Sparkles,
    bgColor: "bg-primary/10",
    borderColor: "border-primary/20",
    label: "Dungeon Master",
  },
  player_action: {
    icon: User,
    bgColor: "bg-chart-5/10",
    borderColor: "border-chart-5/20",
    label: "Your Action",
  },
  combat: {
    icon: Swords,
    bgColor: "bg-destructive/10",
    borderColor: "border-destructive/20",
    label: "Combat",
  },
  dice_roll: {
    icon: Dice6,
    bgColor: "bg-chart-3/10",
    borderColor: "border-chart-3/20",
    label: "Dice Roll",
  },
  system: {
    icon: Info,
    bgColor: "bg-muted",
    borderColor: "border-border",
    label: "System",
  },
  loot: {
    icon: Coins,
    bgColor: "bg-primary/10",
    borderColor: "border-primary/20",
    label: "Loot",
  },
  level_up: {
    icon: Star,
    bgColor: "bg-accent/10",
    borderColor: "border-accent/20",
    label: "Level Up!",
  },
}

export const NarrationPanel = forwardRef<HTMLDivElement, NarrationPanelProps>(
  function NarrationPanel({
    events,
    isLoading,
    streamingText,
    className,
    enableVoice = false,
    enableImages = false,
    characterLook,
    currentPlayer,
    sceneLocation,
    hasLivingScene,
    sessionId,
    bookmarks = [],
    onBookmarksChange,
    onChoiceSelect,
    choices,
    highlightedMessageId = null,
    canReact = false,
    turnReactions,
    onTurnReactionsChange,
    allowStoryShare = false,
    canPublishShareMoment = false,
    campaignTitle = "",
    worldName = "",
    bondLine = null,
  }, ref) {
    const { prefs } = useReaderPreferences()
    const tts = useTTS({ enabled: enableVoice, speed: 0.95 })
    const [, setLastSpokenEventId] = useState<string | null>(null)
    const scrollRootRef = useRef<HTMLDivElement | null>(null)
    const [progress, setProgress] = useState(0)
    const narrationNumbers = useMemo(() => narrationTurnNumbers(events), [events])

    const setScrollRoot = useCallback((node: HTMLDivElement | null) => {
      scrollRootRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    }, [ref])

    useEffect(() => {
      const root = scrollRootRef.current
      const viewport = root?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? root
      if (!viewport) return
      const update = () => {
        setProgress(computeReadingProgress(viewport.scrollTop, viewport.scrollHeight, viewport.clientHeight))
      }
      update()
      viewport.addEventListener("scroll", update, { passive: true })
      const resize = new ResizeObserver(update)
      resize.observe(viewport)
      if (viewport.firstElementChild) resize.observe(viewport.firstElementChild)
      return () => {
        resize.disconnect()
        viewport.removeEventListener("scroll", update)
      }
    }, [])

    // Auto-speak latest narration event
    const latestNarration = events.filter((e) => e.event_type === "narration").at(-1)
    const handleVoiceToggle = useCallback(() => {
      if (!latestNarration) return
      
      if (tts.isPlaying) {
        tts.stop()
      } else {
        // Strip any markdown/HTML for clean TTS
        const cleanText = decodeNarrationMessage(latestNarration.message).narration
          .replace(/\*\*([^*]+)\*\*/g, "$1")
          .replace(/\*([^*]+)\*/g, "$1")
          .replace(/\[([^\]]+)\]/g, "")
          .replace(/🎲[^\n]+/g, "")
          .trim()
        tts.speak(cleanText)
        setLastSpokenEventId(latestNarration.id)
      }
    }, [latestNarration, tts])
    
    return (
      <div className="relative h-full min-h-0 min-w-0 max-w-full overflow-hidden">
        <ReadingProgressBar value={progress} />
        <ScrollArea
          ref={setScrollRoot}
          className={cn("game-story-scroll h-full overflow-x-hidden", className)}
        >
        <div
          className={cn(
            "px-3 sm:px-4 space-y-1 max-w-3xl mx-auto w-full",
            events.length <= 2 ? "py-2" : "py-3",
          )}
          data-reader-size={prefs.fontSize}
          data-reader-leading={prefs.lineComfort}
        >
          {/* Voice control header */}
          {enableVoice && latestNarration && (
            <div className="flex items-center justify-end mb-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleVoiceToggle}
                className="min-h-11 px-3 gap-1.5 text-xs"
              >
                {tts.isLoading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : tts.isPlaying ? (
                  <VolumeX className="size-3.5" />
                ) : (
                  <Volume2 className="size-3.5" />
                )}
                {tts.isPlaying ? "Stop" : "Listen"}
              </Button>
            </div>
          )}
          
          {events.length === 0 && !isLoading && !streamingText && (
            <div className="flex flex-col items-center justify-center py-14 sm:py-16 text-center gap-3 px-4">
              <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="size-6 text-primary/60" />
              </div>
              <p className="font-display text-lg text-foreground/70">Story appears here</p>
              <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                Scenes show as cards. Pick a gold button under the latest scene, or type your own action below.
              </p>
            </div>
          )}

          {events.map((event, index) => {
            const prevEvent = events[index - 1]
            const showDateDivider =
              index === 0 ||
              (prevEvent && new Date(event.created_at).toDateString() !== new Date(prevEvent.created_at).toDateString())

            return (
              <div key={event.id} data-story-event={event.event_type}>
                {showDateDivider && (
                  <div data-story-date className={cn("flex items-center gap-3", events.length <= 2 ? "my-2" : "my-4")}>
                    <Separator className="flex-1" />
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {new Date(event.created_at).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <Separator className="flex-1" />
                  </div>
                )}
                <EventMessage
                  event={event}
                  isLatest={index === events.length - 1}
                  enableImages={enableImages}
                  characterLook={characterLook}
                  currentPlayer={currentPlayer}
                  sceneLocation={sceneLocation}
                  hasLivingScene={hasLivingScene}
                  sessionId={sessionId}
                  bookmarks={bookmarks}
                  onBookmarksChange={onBookmarksChange}
                  readerFontSize={prefs.fontSize}
                  readerLineComfort={prefs.lineComfort}
                  onChoiceSelect={onChoiceSelect}
                  panelChoices={choices}
                  highlighted={highlightedMessageId === event.id}
                  canReact={canReact}
                  turnReactions={turnReactions}
                  onTurnReactionsChange={onTurnReactionsChange}
                  allowStoryShare={allowStoryShare}
                  canPublishShareMoment={canPublishShareMoment}
                  campaignTitle={campaignTitle}
                  worldName={worldName}
                  bondLine={bondLine}
                  narrationTurnNumber={narrationNumbers[index]}
                />
              </div>
            )
          })}

          {streamingText ? (
            <div className="story-narration-page my-3 p-4 sm:p-5" aria-busy="true">
              <p className="text-xs font-display tracking-[0.12em] uppercase text-primary/90 mb-2">Now writing…</p>
              <div
                className="story-prose whitespace-pre-wrap break-words"
                data-reader-size={prefs.fontSize}
                data-reader-leading={prefs.lineComfort}
              >
                <NarrationLayout
                  narration={streamingText}
                  streaming
                  readerFontSize={prefs.fontSize}
                  readerLineComfort={prefs.lineComfort}
                />
              </div>
              <span className="inline-block w-0.5 h-[1.1em] ml-0.5 bg-primary/80 motion-safe:animate-pulse align-text-bottom" aria-hidden />
            </div>
          ) : null}

          {isLoading && <NarrationSkeleton label="The next page unfurls…" />}
          {/* Scroll anchor */}
          <div className="h-2" />
        </div>
      </ScrollArea>
      </div>
    )
  },
)

function EventMessage({
  event,
  isLatest,
  enableImages = false,
  characterLook,
  currentPlayer,
  sceneLocation,
  hasLivingScene,
  sessionId,
  bookmarks,
  onBookmarksChange,
  readerFontSize,
  readerLineComfort,
  onChoiceSelect,
  panelChoices,
  highlighted = false,
  canReact = false,
  turnReactions,
  onTurnReactionsChange,
  allowStoryShare = false,
  canPublishShareMoment = false,
  campaignTitle = "",
  worldName = "",
  bondLine = null,
  narrationTurnNumber = 0,
}: {
  event: GameEvent
  isLatest: boolean
  enableImages?: boolean
  characterLook?: string
  currentPlayer?: Player | null
  sceneLocation?: string | null
  hasLivingScene?: boolean
  sessionId?: string
  bookmarks?: StoryBookmark[]
  onBookmarksChange?: (bookmarks: StoryBookmark[]) => void
  readerFontSize: ReaderFontSize
  readerLineComfort: ReaderLineComfort
  onChoiceSelect?: (choice: string) => void
  panelChoices?: string[]
  highlighted?: boolean
  canReact?: boolean
  turnReactions?: TurnReactions
  onTurnReactionsChange?: (reactions: TurnReactions | undefined) => void
  allowStoryShare?: boolean
  canPublishShareMoment?: boolean
  campaignTitle?: string
  worldName?: string
  bondLine?: string | null
  narrationTurnNumber?: number
}) {
  const heroMeta = currentPlayer ? characterMetaFromConditions(currentPlayer.conditions) : null
  const heroLookLine =
    heroMeta ? formatAppearanceSummary(heroMeta).slice(0, 120) : characterLook ?? null
  const { narration: displayMessage, choices: derivedChoices } = useMemo(
    () => event.event_type === "narration" ? playableNarration(event.message) : decodeNarrationMessage(event.message),
    [event.message, event.event_type],
  )
  const choices = isLatest && panelChoices && panelChoices.length > 0 ? panelChoices : derivedChoices
  const config = EVENT_CONFIG[event.event_type] || EVENT_CONFIG.system
  const Icon = config.icon
  const isNarration = event.event_type === "narration"
  const isAction = event.event_type === "player_action"
  const isSystem = event.event_type === "system"
  const isLevelUp =
    event.event_type === "level_up" ||
    event.message.toLowerCase().includes("level up") ||
    event.message.toLowerCase().includes("reached level")
  const isQuestComplete =
    event.event_type === "system" &&
    (/quest complete|quest fulfilled|objective complete/i.test(event.message) ||
      /side quest.*complete/i.test(event.message))
  const beatTitle = isNarration ? narrationBeatTitle(event.message, sceneLocation) : null
  const speakerName = beatTitle
  const speakerDef = beatTitle ? npcDefinitionByName(beatTitle) : null
  const playerActionParts = isAction ? splitPlayerActionMessage(event.message) : null
  const showAffection =
    isNarration &&
    speakerDef?.romanceable &&
    /warm|closer|hand|heart|kiss|linger|smile|trust|affection/i.test(event.message)

  return (
    <div
      data-message-id={event.id}
      id={`story-message-${event.id}`}
      className={cn(
        "group rounded-xl motion-safe:transition-shadow",
        isLatest && "motion-safe:animate-in fade-in slide-in-from-bottom-1 duration-200",
        isNarration && "my-3",
        isAction && "my-2",
        isSystem && "my-1",
        highlighted && "ring-2 ring-primary/60",
      )}
    >
      {/* Player action — compact inline style */}
      {isAction && (
        <div className={cn(
          "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-chart-5/25 border-l-[3px] border-l-chart-5/70",
          config.bgColor,
        )}>
          <div className="size-7 rounded-full bg-chart-5/15 flex items-center justify-center shrink-0">
            <Icon className="size-3.5 text-chart-5" />
          </div>
          <p className="min-w-0 flex-1 text-[15px] text-chart-5/95 italic font-sans leading-snug">
            {playerActionParts?.speaker ? (
              <>
                <span className="font-medium not-italic text-chart-5">{playerActionParts.speaker}: </span>
                {formatInline(playerActionParts.body.replace(/\*\*/g, ""))}
              </>
            ) : (
              formatInline((playerActionParts?.body ?? event.message).replace(/\*\*/g, ""))
            )}
          </p>
          <span className="text-[10px] text-muted-foreground shrink-0">{formatTime(event.created_at)}</span>
        </div>
      )}

      {/* System message — minimal */}
      {isSystem && (
        <div className="flex flex-col gap-2">
          {(isLevelUp || isQuestComplete) && (
            <CelebrationBurst
              variant={isLevelUp ? "level_up" : "quest_complete"}
              label={isLevelUp ? event.message : event.message}
              show
            />
          )}
          {!isLevelUp && !isQuestComplete && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50">
              <Icon className="size-3 text-muted-foreground shrink-0" />
              <p className="text-xs text-muted-foreground flex-1 leading-snug">{event.message}</p>
              <span className="text-[10px] text-muted-foreground/60 shrink-0">{formatTime(event.created_at)}</span>
            </div>
          )}
        </div>
      )}

      {event.event_type === "loot" && <LootReveal message={event.message} createdAt={event.created_at} />}

      {/* Dice roll — compact animated chip */}
      {event.event_type === "dice_roll" && (
        <div className="flex items-center gap-2 my-2 animate-in zoom-in-95 duration-300">
          {event.dice_data ? (
            <DiceRollDisplay roll={event.dice_data} />
          ) : (
            <span className="text-sm text-foreground">{event.message}</span>
          )}
          <span className="text-[10px] text-muted-foreground ml-auto">{formatTime(event.created_at)}</span>
        </div>
      )}

      {/* Combat — red-accented card */}
      {event.event_type === "combat" && (
        <div className={cn(
          "px-4 py-3 rounded-xl border",
          config.bgColor,
          config.borderColor,
        )}>
          <div className="flex items-center gap-2 mb-2">
            <Icon className="size-4 text-destructive" />
            <Badge variant="destructive" className="text-[10px]">Combat</Badge>
            <span className="text-[10px] text-muted-foreground ml-auto">{formatTime(event.created_at)}</span>
          </div>
          <div className="text-sm text-foreground leading-relaxed">{formatNarration(event.message)}</div>
        </div>
      )}

      {/* Narration — main story block with full formatting */}
      {isNarration && (
        <div className={cn(
          "story-narration-page px-4 py-3 sm:px-5 sm:py-4",
          isLatest && "motion-safe:animate-pulse-glow",
        )}>
          {isLatest && sceneLocation && !hasLivingScene && (
            <SceneHeaderArt
              regionSlug={regionSlugFromLocation(sceneLocation)}
              locationLabel={sceneLocation}
              hero={
                currentPlayer
                  ? {
                      name: currentPlayer.character_name ?? "Hero",
                      portraitUrl: heroMeta?.portraitUrl,
                      archetypeId: heroMeta?.archetypeId,
                      portraitAltDetail: heroLookLine,
                    }
                  : undefined
              }
            />
          )}
          {/* Header */}
          <div data-story-byline className="flex items-center gap-3 mb-3 pb-2 border-b border-primary/15">
            {(() => {
              const speaker = detectSpeakingNpcName(event.message)
              const npcKey = speaker ? npcAssetKeyFromName(speaker) : null
              if (speaker && !isBlockedSpeakerName(speaker)) {
                const npc = npcDefinitionByName(speaker)
                if (npc) {
                  return (
                    <NpcPortrait
                      name={speaker}
                      npcSlug={npc.id}
                      size={44}
                      className="h-11 w-11 shrink-0 sm:h-14 sm:w-14"
                      speaking
                    />
                  )
                }
              }
              if (speakerName && npcDefinitionByName(speakerName) && !isBlockedSpeakerName(speakerName)) {
                const npc = npcDefinitionByName(speakerName)
                return (
                  <NpcPortrait
                    name={speakerName}
                    npcSlug={npc?.id ?? speakerName}
                    size={44}
                    className="h-11 w-11 shrink-0 sm:h-14 sm:w-14"
                  />
                )
              }
              return (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[var(--gold-deep)] bg-gradient-to-b from-[var(--el-raised)] to-[var(--el-bg)] sm:h-14 sm:w-14">
                  <span className="font-display text-lg text-primary sm:text-xl">✦</span>
                  <span className="sr-only">{beatTitle || sceneLocation || "Narration"}</span>
                </div>
              )
            })()}
            {beatTitle ? (
              <span className="text-lg font-medium font-display text-primary leading-snug flex items-center gap-1.5 min-w-0">
                <span className="truncate">{beatTitle}</span>
                <AffectionPulse active={showAffection} />
              </span>
            ) : (
              <span className="text-sm font-medium text-muted-foreground">Dungeon Master</span>
            )}
            {sessionId && onBookmarksChange ? (
              <StoryBookmarkButton
                sessionId={sessionId}
                eventId={event.id}
                saved={Boolean(bookmarks?.some((row) => row.eventId === event.id))}
                onBookmarksChange={onBookmarksChange}
              />
            ) : null}
            <span className="text-[10px] text-muted-foreground ml-auto shrink-0">{formatTime(event.created_at)}</span>
          </div>

          {enableImages && isLatest && displayMessage.length > 60 && (
            <div className="mb-3">
              <SceneImage
                narration={displayMessage}
                characterLook={characterLook}
                autoGenerate
                className="shadow-md"
              />
            </div>
          )}

          <div
            className="story-prose break-words"
            data-reader-size={readerFontSize}
            data-reader-leading={readerLineComfort}
          >
            <NarrationLayout
              narration={displayMessage}
              readerFontSize={readerFontSize}
              readerLineComfort={readerLineComfort}
              useLegacyChoiceCards={false}
              isLatest={isLatest}
              choices={isLatest ? choices : []}
              onChoiceSelect={isLatest ? onChoiceSelect : undefined}
            />
          </div>

          {event.dice_data && event.event_type !== "narration" && event.event_type !== "dice_roll" ? (
            <div className="mt-3">
              <DiceRollDisplay roll={event.dice_data} />
            </div>
          ) : null}

          {isLatest && bondLine && (
            <p
              className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-popover/90 px-3 py-1.5 text-xs text-muted-foreground"
              aria-live="polite"
            >
              {bondLine}
            </p>
          )}
          <details className="mt-2 border-t border-primary/20">
            <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
              Reading options{allowStoryShare ? " & sharing" : ""}
            </summary>
            <div className="mt-3 flex min-w-0 flex-wrap gap-2">
              <ReadAloudButton text={displayMessage} turnId={event.id} />
              {allowStoryShare ? (
                <StoryMomentShare
                  input={{
                    excerpt: displayMessage,
                    campaignTitle,
                    heroName: currentPlayer?.character_name ?? "",
                    worldName,
                    reactionLabel: (() => {
                      const key = turnReactions?.[event.id] as TurnReactionKey | undefined
                      return key ? TURN_REACTION_LABELS[key] : undefined
                    })(),
                    turnNumber: narrationTurnNumber > 0 ? narrationTurnNumber : undefined,
                    isMatureSession: false,
                  }}
                />
              ) : null}
              {canPublishShareMoment && sessionId && isNarration && /^[0-9a-f-]{36}$/i.test(event.id) ? (
                <ShareMomentButton sessionId={sessionId} turnId={event.id} />
              ) : null}
            </div>

            {canReact &&
            sessionId &&
            onTurnReactionsChange &&
            /^[0-9a-f-]{36}$/i.test(event.id) ? (
              <TurnReactionBar
                sessionId={sessionId}
                eventId={event.id}
                active={(turnReactions?.[event.id] as TurnReactionKey | undefined) ?? null}
                reactions={turnReactions}
                onChange={onTurnReactionsChange}
              />
            ) : null}

            {isLatest && isNarration && sessionId && keepsakeQuote(event.message) && (
              <div className="flex flex-wrap gap-2 mt-4">
                <ShareKeepsakeButton
                  quote={keepsakeQuote(event.message)}
                  chapterTitle={sceneLocation || "Eldoria"}
                  characterName={currentPlayer?.character_name ?? null}
                  title={currentPlayer?.character_name || "A moment in Eldoria"}
                />
                <CaptureKeepsakeButton
                  sessionId={sessionId}
                  title={(currentPlayer?.character_name || "A moment in Eldoria").slice(0, 120)}
                  caption={keepsakeQuote(event.message)}
                  sceneKey={sceneArtKeyFromLocation(sceneLocation)}
                  imageUrl={`/api/art/${encodeURIComponent(sceneArtKeyFromLocation(sceneLocation))}`}
                />
              </div>
            )}
          </details>
        </div>
      )}
    </div>
  )
}

function DiceRollDisplay({ roll }: { roll: DiceRoll }) {
  const isSuccess = roll.success === true
  const isFail = roll.success === false
  const line = formatPlainDiceSummary(roll)

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm motion-dice-roll",
        "border shadow-sm",
        isSuccess && "bg-accent/15 border-accent/35 text-foreground",
        isFail && "bg-destructive/10 border-destructive/30 text-foreground",
        !isSuccess && !isFail && "bg-chart-3/10 border-chart-3/25 text-foreground",
      )}
    >
      <Dice6 className={cn("size-4 shrink-0", isSuccess && "text-accent", isFail && "text-destructive", "animate-[bounce_0.6s_ease-in-out_1]")} />
      <span className="font-sans leading-snug">{line}</span>
    </div>
  )
}

function formatNarration(text: string): ReactNode {
  // Split on double (or more) newlines for paragraph breaks
  const paragraphs = text.split(/\n{2,}/)

  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, i) => {
        // Skip empty paragraphs
        if (!paragraph.trim()) return null

        // Detect section headers like "**Combat:**" or "### Section"
        if (/^\*{2}[^*]+\*{2}:?\s*$/.test(paragraph.trim()) || /^#{1,3}\s/.test(paragraph.trim())) {
          const clean = paragraph.replace(/^#+\s/, "").replace(/\*\*/g, "")
          return (
            <p key={i} className="font-display text-primary font-semibold text-sm tracking-wide mt-4 mb-1">
              {clean}
            </p>
          )
        }

        // Handle single-newline line breaks within a paragraph (lists, verse, etc.)
        const lines = paragraph.split(/\n/)

        return (
          <p key={i} className="text-foreground">
            {lines.map((line, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {formatInline(line)}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}

/** Format inline markdown within a single line of text. */
function formatInline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|"[^"]+")/)
  return parts.map((part, j) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={j} className="text-primary font-semibold">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={j} className="text-muted-foreground italic">{part.slice(1, -1)}</em>
    }
    if (part.startsWith('"') && part.endsWith('"')) {
      return <span key={j} className="text-primary/90 font-medium">{part}</span>
    }
    return part.replace(/\*/g, "")
  })
}

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

function DialogueNpcPortrait({ name, assetKey }: { name: string; assetKey: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?"
  const monogram = (
    <div
      className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[var(--el-raised)] to-[var(--el-bg)]"
      aria-hidden
    >
      <span className="font-display text-lg text-primary sm:text-xl">{initial}</span>
    </div>
  )
  return (
    <div
      className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border-[1.5px] border-[var(--gold-deep)] sm:h-14 sm:w-14"
      title={name}
    >
      <CachedArtImage
        assetKey={assetKey}
        alt={name}
        fill
        sizes="(max-width: 640px) 44px, 56px"
        className="object-cover"
        framing="face"
        placeholder={monogram}
      />
    </div>
  )
}
