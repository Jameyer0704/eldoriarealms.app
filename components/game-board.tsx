"use client"

import { placeLabel } from "@/lib/game/place-label"
import { campaignCardDisplayTitle } from "@/lib/game/campaign-display"
import { savedScene } from "@/lib/game/saved-scene"
import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { restoreCourtRecord } from "@/app/actions/tideglass-actions"
import { isTideComplete, readTide, tideView } from "@/lib/game/tideglass"
import { NarratorMode } from "./game/narrator-mode"
import { rewindAlreadySpent } from "@/lib/game/turn-snapshot"
import { CourtProgress, CourtReturn } from "@/components/game/court-progress"
import { CourtThreads } from "@/components/game/court-threads"
import play from "@/components/game/play.module.css"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import type { GameSession, Player, GameEvent, LevelUpReward, DiceRoll } from "@/lib/types"
import { worldView } from "@/lib/game/world-view"
import { arrivalAt } from "@/lib/game/arrival"
import { readOpeningChoices } from "@/lib/game/opening-choice-source"
import { BoardCreatorEntry } from "@/components/game/board-creator-entry"
import { BoardLivingScene } from "@/components/game/board-living-scene"
import { BoardPlayLayout } from "@/components/game/board-play-layout"
import { BoardToolPanels } from "@/components/game/board-tool-panels"
import { WorldCanvas } from "@/components/game/world-canvas"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import { WorldView2D } from "@/components/world2d/world-view-2d"
import { regionMapUrl } from "@/lib/world2d/tile-manifest"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { resolveWorld2dBoard, warnWorld2dBoardFallback } from "@/lib/game/explore/world2d-board"
import { isWorld2dEnabled } from "@/lib/world2d/kill-switch"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { buildMapTravelExploreRequest } from "@/lib/game/explore/map-travel-action"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import type { LocationId } from "@/lib/game/locations"
import { canvasPosition } from "@/lib/game/world-canvas"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RoleplayInput } from "./game/roleplay-input"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import {
  ChevronDown,
  Send,
  AlertCircle,
  Loader2,
  Map,
  BookOpen,
  Dice6,
  Package,
  X,
} from "lucide-react"
import {
  getGameEvents,
  prepareGameStoryOpening,
} from "@/app/actions/game-engine-actions"
import { invokeServerAction, isStaleDeployClientError, tryAutoReloadForStaleDeploy } from "@/lib/client/stale-deploy"
import {
  SPEND_BREAKER_FREE_MESSAGE,
  SPEND_BREAKER_GLOBAL_MESSAGE,
} from "@/lib/billing/spend-breaker-math"
import { showLatestScene, revealLatestNarration, isStoryLogNearEnd, onStoryLogScroll, scrollStoryLogToEnd } from "@/lib/client/scroll-story-log"
import { useIosVisualViewport } from "@/lib/client/use-ios-visual-viewport"
import { rollTurn } from "@/lib/game/roll-turn"
import { useGameEvents } from "@/hooks/useGameEvents"
import { useGameData } from "@/hooks/useGameData"
import {
  getSessionStoryMemory,
  pauseGameSession,
  resumeGameSession,
  setSessionContentMode,
  setMatureCraft,
  setCampaignDifficulty,
} from "@/app/actions/game-actions"
import {
  dropInventoryItem,
  setItemEquipped,
  useInventoryItem as consumeInventoryItem,
} from "@/app/actions/inventory-actions"
import {
  diffBonds,
  parseStoryMemory,
  type AffectionDelta,
  type StoryMemory,
} from "@/lib/game/story-memory"
import {
  diffBondWordNotes,
  findRomanceMilestoneNpc,
  type BondWordNote,
} from "@/lib/game/bonds"
import { BondChangeNote } from "@/components/bonds/bond-change-note"
import { MilestoneCard } from "@/components/bonds/milestone-card"
import { LocationScene } from "@/components/locations/location-scene"
import { LOCATIONS, locationById, resolveLocationId } from "@/lib/game/locations"
import { composerDraftBlocksTravel, travelBlockMessage } from "@/lib/game/composer-travel-guard"
import { guestTurnMeterLabel } from "@/lib/game/guest-turn-meter"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { isStoryAdvancingEventType, pinEligibleD20Roll } from "@/lib/game/d20-banner-pin"
import type { JournalTabId } from "@/components/journal/journal-tabs"
import type { RomanceStage } from "@/lib/game/bonds/types"
import { readWorldClock, timeLabel } from "@/lib/game/world-clock"
import {
  giveStoryItem,
  useStoryItem as consumeStoryItem,
} from "@/app/actions/inventory-actions"
import { LevelUpModal } from "@/components/level-up-modal"
import { cn } from "@/lib/utils"
import { NarrationSkeleton } from "@/components/hud/narration-skeleton"

// HUD Components
import { CombatPanel, NarrationPanel } from "@/components/hud"
import { CombatActionBar } from "@/components/hud/combat-action-bar"
import { useGameSettingsSafe } from "@/contexts/game-settings"
import {
  contentModeErrorMessage,
  DEFAULT_MATURE_CRAFT,
  STORY_INIT_FAILED,
  type MatureCraft,
} from "@/lib/ai/content-mode"
import { markTurn, readTurn, returningTurn, savedReplyFollowsAction, storyPanel } from "@/lib/game/returning-turn"
import { readDmStream } from "@/lib/ai/read-dm-stream"
import {
  countNarrationEvents,
  formatPlayerActionMessage,
  hasPersistedPlayerAction,
  latestEventCursor,
  shouldClearStreamedNarration,
} from "@/lib/game/events"
import {
  characterMetaFromConditions,
  formatAppearanceForPrompt,
} from "@/lib/game/character-meta"
import { decodeNarrationMessage, ensurePlayableChoices, parseStakedChoice, playableNarration, visibleBondLine } from "@/lib/game/dm-choices"
import { parseRollRequest } from "@/lib/game/roll-request"
import { DEV_THREAD_FIXTURE_ID, devThreadFixtureEvents } from "@/lib/game/dev-thread-fixture"
import { toast } from "sonner"
import { getPartyTurnQuota, type QuotaView } from "@/app/actions/billing-actions"
import {
  isPlayerMuted,
  PARTY_HOST_OUT_OF_TURNS,
  PARTY_MUTED_MESSAGE,
  JOIN_AGE_GATE_MESSAGE,
} from "@/lib/game/party-gate"
import type { UpgradePackCard, UpgradePlanCard } from "@/components/game/in-game-upgrade-modal"
import { TurnUpgradeSheet } from "@/components/billing/turn-upgrade-sheet"
import { shouldOfferTurnRefill, turnsRemaining } from "@/lib/billing/turn-remaining"

// Game board sub-components (presentational; this container owns all state)
import {
  GameHeader,
  GameSidebar,
  MobileDrawerContent,
  type DrawerTab,
  AgeVerificationModal,
} from "@/components/game"
import { ChapterRecapBanner } from "@/components/game/chapter-recap-card"
import { SaveStoryBanner } from "@/components/game/save-story-banner"
import {
  buildChapterRecap,
  chapterRecapTurnCount,
  shouldShowChapterRecap,
} from "@/lib/game/chapter-recap"
import {
  countPlayerActions,
  shouldOpenStoryOnLoad,
  shouldOpenStoryOnTurnOne,
  shouldShowGuestSavePrompt,
} from "@/lib/game/save-story"
import {
  evaluateMilestones,
  milestoneInputFromSession,
  newlyUnlocked,
} from "@/lib/game/milestones"
import { RewindLastTurnButton } from "@/components/game/rewind-last-turn"
import { BossIntro } from "@/components/motion/boss-intro"
import { JumpToLatestPill } from "@/components/game/jump-to-latest"
import { playDiceSfx, playMilestoneSfx, playSfx, unlockSfx } from "@/lib/audio/sfx"
import { d20BannerModel, shouldClearD20BannerForLogEvent } from "@/lib/game/dice-summary"
import type { ApproachId } from "@/lib/game/approach"
import { ApproachPills } from "@/components/game/approach-pills"
import { D20RollBanner } from "@/components/game/d20-roll-banner"
import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import { replaceBookmarks, type StoryBookmark } from "@/lib/game/story-bookmarks"
import { applyFreshPinnedFacts, type PinnedFact } from "@/lib/game/pinned-facts"
import { applyFreshPlayerNotes } from "@/lib/game/player-notes"
import { applyFreshTurnReactions, type TurnReactions } from "@/lib/game/turn-reactions"
import { applyFreshDmLength, type DmLength } from "@/lib/game/dm-length"
import { buildHeroCardData } from "@/lib/game/hero-card"
import { QuickReferenceModal } from "@/components/hud/quick-reference-modal"
import { StorybookReaderModal } from "@/components/hud/storybook-reader-modal"
import { AmbienceHost } from "@/components/hud/ambience-host"
import {
  COMPOSER_DRAFT_DEBOUNCE_MS,
  clearComposerDraft,
  isTransportTurnFailure,
  loadComposerDraft,
  saveComposerDraft,
} from "@/lib/game/composer-draft"
import {
  clearPendingTurn,
  loadPendingTurn,
  newClientActionId,
  savePendingTurn,
} from "@/lib/game/pending-turn"
import { classifyPlayTurnFailure } from "@/lib/game/play-turn-failure"
import { turnErrorCopy } from "@/lib/game/turn-error-copy"
import {
  clearFailedTurn,
  loadFailedTurn,
  saveFailedTurn,
} from "@/lib/game/failed-turn"
import {
  TRANSCRIPT_HIGHLIGHT_MS,
  type TranscriptSearchMessage,
} from "@/lib/game/transcript-search"
import { matchGameShortcut } from "@/lib/game/keyboard-shortcuts"
import type { ChapterTimelineMessage } from "@/lib/game/chapter-timeline"
import { buildQuickGlance } from "@/lib/game/quick-glance"
import { QuickGlanceStrip } from "@/components/game/quick-glance-strip"
import {
  PlayAlertRail,
  PlayBottomDock,
  PlayNarrationSheet,
  PlayStoryRail,
  PlayRollStrip,
  PlayTurnAffordance,
  PlayWorldStage,
  type PlayDockAction,
} from "@/components/game"
import { buildDiscoveredLocations, travelPrefill } from "@/lib/game/world-map-log"

type RightPanel = "dice" | "map" | "spellbook" | "inventory"

interface GameBoardProps {
  onQuest?: (draft: string) => void
  harborDraft?: string
  destination?: string
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
  isGuest?: boolean
  canPublishShareMoment?: boolean
  playStreak?: number
  usPurchasesAllowed?: boolean
  exploreScenesByLocationId?: Record<string, ExploreScene>
  onGuestTurnSettled?: () => void
  onGuestTurnSent?: () => void
  onGuestTurnLimit?: () => void
  guestTurnsUsed?: number
  guestSavePromptDismissed?: boolean
}

function draftStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null
  } catch {
    // Browsers may deny even reading the storage property.
    return null
  }
}

export function GameBoard({
  onQuest,
  harborDraft,
  destination,
  session: initialSession,
  currentPlayer: initialPlayer,
  allPlayers: _initialPlayers,
  isGuest = false,
  canPublishShareMoment = false,
  playStreak = 0,
  usPurchasesAllowed = true,
  exploreScenesByLocationId,
  onGuestTurnSettled,
  onGuestTurnSent,
  onGuestTurnLimit,
  guestTurnsUsed = 0,
  guestSavePromptDismissed = false,
}: GameBoardProps) {
  const gameSettings = useGameSettingsSafe()
  const searchParams = useSearchParams()
  const world2dKillSwitchOn = useMemo(
    () => isWorld2dEnabled({ worldQuery: searchParams.get("world") }),
    [searchParams],
  )

  // Server-synced game data (player, party members, event log, inventory)
  // extracted into a hook for testability and to keep this container smaller.
  const {
    currentPlayer,
    allPlayers,
    events,
    setEvents,
    inventory,
    currentLocation,
    setCurrentLocation,
    loadGameData,
    reloadFromScratch,
    loadGameDataRef,
  } = useGameData(
    initialSession.id,
    initialPlayer,
    process.env.NODE_ENV !== "production" && initialSession.id === DEV_THREAD_FIXTURE_ID
      ? devThreadFixtureEvents()
      : [],
  )

  // Local / transient UI state (input, panels, transient roll/combat UI, etc.)
  const [playerAction, setPlayerAction] = useState(() => {
    if (typeof window === "undefined") return ""
    return loadComposerDraft(draftStorage(), initialSession.id) ?? ""
  })
  const [isOffline, setIsOffline] = useState(false)
  const [failedAction, setFailedAction] = useState<{
    text: string
    uncertain: boolean
    actionId?: string
    narrationCount?: number
    refresh?: "checking" | "checked" | "failed"
  } | null>(null)
  const skipFailedTurnSaveRef = useRef(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [reading, setReading] = useState(true)
  const [sceneView, setSceneView] = useState<"explore" | "read">("explore")
  const storyPeekRef = useRef(false)
  const [journey, setJourney] = useState(destination)
  useEffect(() => {
    if (!destination) return
    const url = new URL(window.location.href)
    url.searchParams.delete("destination")
    window.history.replaceState(window.history.state, "", url)
  }, [destination])
  const [approach, setApproach] = useState<ApproachId | null>(null)
  const [liveRoll, setLiveRoll] = useState<DiceRoll | null>(null)
  const dismissedRollKey = useRef<string | null>(null)
  const [sendingTurn, setIsSending] = useState(false)
  const [recovering, setRecovering] = useState<ReturnType<typeof readTurn>>(null)
  const [modeBusy, setModeBusy] = useState(false)
  const turnBusy = sendingTurn || recovering !== null
  const isSending = turnBusy || modeBusy
  const soloCourt = initialSession.max_players === 1 && !!initialSession.story_memory?.tideglass
  const harbor = useMemo(() => {
    if (!soloCourt || initialSession.story_memory?.starterScenarioId !== "sunken-court") return
    const saved = readTide(initialSession.story_memory.tideglass)
    return saved && !isTideComplete(saved) ? tideView(saved) : undefined
  }, [soloCourt, initialSession.story_memory])
  const [error, setError] = useState<string | null>(null)
  const [quotaView, setQuotaView] = useState<(QuotaView & { payer?: "you" | "host" }) | null>(null)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [storybookOpen, setStorybookOpen] = useState(false)
  const [billingOffers, setBillingOffers] = useState<{
    plans: UpgradePlanCard[]
    pack: UpgradePackCard
  } | null>(null)
  const pendingTurnRef = useRef<{ body: { action?: string; roll?: boolean }; restore?: string; mapClick?: boolean } | null>(null)
  const turnSheetStorageFailed = useRef(false)
  const devThreadFixture =
    process.env.NODE_ENV !== "production" && initialSession.id === DEV_THREAD_FIXTURE_ID
  const [isInitializing, setIsInitializing] = useState(!devThreadFixture)
  // Multiplayer turn (from SSE sync); null = unclaimed / solo.
  const [currentTurnPlayerId, setCurrentTurnPlayerId] = useState<string | null>(
    initialSession.current_turn_player_id ?? null,
  )
  // Optimistic echo of the player's own action while the DM responds.
  const [optimisticAction, setOptimisticAction] = useState<string | null>(null)
  const [streamingNarration, setStreamingNarration] = useState<string | null>(null)
  const narrationBaseline = useRef<number | null>(null)

  // Desktop sidebar state
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(false)
  const [rightPanelContent, setRightPanelContent] = useState<RightPanel | null>(null)

  // Mobile drawer state
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [transcriptJump, setTranscriptJump] = useState<{ id: string; token: number } | null>(null)
  const transcriptJumpRef = useRef<{ id: string; token: number } | null>(null)
  const [mobileDrawerTab, setMobileDrawerTab] = useState<DrawerTab>("character")
  const [journalTabRequest, setJournalTabRequest] = useState<JournalTabId | null>(null)
  const [journalTabNonce, setJournalTabNonce] = useState(0)
  const [storySearchRequest, setStorySearchRequest] = useState(0)

  // Game / interaction state
  // Sync nsfwMode with game settings context
  const nsfwMode = gameSettings.matureMode
  const setNsfwMode = gameSettings.setMatureMode
  const check = useMemo(() => rollTurn(events), [events])
  const pendingDiceRoll = check && !check.saved ? check.request : null
  const isWaitingForRoll = !!check
  useEffect(() => {
    if (!check && error?.startsWith("Narration paused")) setError(null)
  }, [check, error])
  const [bossIntro, setBossIntro] = useState<{ title: string; subtitle?: string } | null>(null)
  const [bossIntroActive, setBossIntroActive] = useState(false)
  const lastBossIntroEventId = useRef<string | null>(null)
  const [levelUpReward, setLevelUpReward] = useState<LevelUpReward | null>(null)
  const lastLevelUpEventId = useRef<string | null>(null)
  const [showAgeVerification, setShowAgeVerification] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const [liveUpdatesEnabled, setLiveUpdatesEnabled] = useState(!devThreadFixture)
  const [storyMemory, setStoryMemory] = useState<StoryMemory | null>(() =>
    parseStoryMemory(initialSession.story_memory) ?? null,
  )
  const readerMemory = useMemo(() => storyMemory
    ? savedScene(storyMemory, currentPlayer.location, initialSession.max_players)
    : null, [storyMemory, currentPlayer.location, initialSession.max_players])

  useEffect(() => {
    if (!storyMemory) return
    const boardId = resolveExploreBoardLocationId(
      storyMemory as unknown as Record<string, unknown>,
      currentPlayer.location ?? "",
    )
    if (!boardId) return
    const label = locationById(boardId).stop ?? locationById(boardId).name
    if (label && placeLabel(label) !== placeLabel(currentLocation)) {
      setCurrentLocation(label)
    }
  }, [storyMemory, currentPlayer.location, setCurrentLocation])
  const [bondDeltas, setBondDeltas] = useState<AffectionDelta[]>([])
  const [bondWordNotes, setBondWordNotes] = useState<BondWordNote[]>([])
  const bondSnapshotReady = useRef(false)
  const prevStoryMemoryRef = useRef<StoryMemory | null>(null)
  const router = useRouter()
  useIosVisualViewport()
  const { prefs } = useReaderPreferences()
  const [pinnedToEnd, setPinnedToEnd] = useState(true)
  const seenSfxIds = useRef<Set<string> | null>(null)
  const seenMilestoneIds = useRef<Set<string> | null>(null)

  const milestoneStatuses = useMemo(
    () =>
      evaluateMilestones(
        milestoneInputFromSession({
          events,
          memory: storyMemory,
          streakDays: playStreak,
        }),
      ),
    [events, storyMemory, playStreak],
  )

  const chapterRecap = useMemo(
    () => {
      const boardId = resolveExploreBoardLocationId(
        storyMemory as unknown as Record<string, unknown> | null,
        currentLocation,
      )
      let recapLocation = currentLocation
      if (boardId) {
        try {
          recapLocation = locationById(boardId).stop ?? locationById(boardId).name
        } catch {
          recapLocation = currentLocation
        }
      }
      return buildChapterRecap({
        memory: storyMemory,
        players: allPlayers,
        events,
        focusPlayerId: currentPlayer.id,
        currentLocation: recapLocation,
      })
    },
    [storyMemory, allPlayers, events, currentPlayer.id, currentLocation],
  )

  const heroCard = useMemo(
    () =>
      buildHeroCardData({
        characterName: currentPlayer.character_name,
        race: currentPlayer.character_race,
        className: currentPlayer.character_class,
        level: currentPlayer.level,
        sessionName: initialSession.name,
        memory: storyMemory,
        events,
        streakDays: playStreak,
      }),
    [currentPlayer, initialSession.name, storyMemory, events, playStreak],
  )

  useEffect(() => {
    // Events start empty and load during init. Seeding before that treats
    // trophies the player already earned as fresh unlocks.
    if (isInitializing) return
    if (seenMilestoneIds.current === null) {
      seenMilestoneIds.current = new Set(
        milestoneStatuses.filter((row) => row.unlocked).map((row) => row.id),
      )
      return
    }
    const previous = milestoneStatuses.map((row) =>
      seenMilestoneIds.current?.has(row.id) ? row : { ...row, unlocked: false },
    )
    for (const row of newlyUnlocked(previous, milestoneStatuses)) {
      seenMilestoneIds.current.add(row.id)
      toast.success(`Trophy unlocked: ${row.title}`)
      unlockSfx()
      playMilestoneSfx(prefs.sfxEnabled)
    }
  }, [isInitializing, milestoneStatuses, prefs.sfxEnabled])

  // Refs for scroll, init guard, and input focus.
  const [logRoot, setLogRoot] = useState<HTMLDivElement | null>(null)
  const initAttempted = useRef(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const returnFocusToComposer = useRef(false)
  const focusComposerAfterPanelClose = useRef(false)
  const playerActionRef = useRef(playerAction)
  const draftSessionRef = useRef(initialSession.id)
  const isSendingRef = useRef(false)
  const skipComposerSaveRef = useRef(true)
  const sendInFlightRef = useRef(false)
  const rollInFlightRef = useRef(false)
  const dmStreamAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (draftSessionRef.current === initialSession.id) {
      playerActionRef.current = playerAction
    }
    isSendingRef.current = turnBusy
  }, [playerAction, turnBusy, initialSession.id])

  useEffect(() => {
    if (typeof window === "undefined") return
    const nextId = initialSession.id
    const previousId = draftSessionRef.current
    if (previousId !== nextId && !sendInFlightRef.current && !isSendingRef.current) {
      saveComposerDraft(draftStorage(), previousId, playerActionRef.current)
    }
    draftSessionRef.current = nextId
    skipComposerSaveRef.current = true
    const loaded = harborDraft ?? loadComposerDraft(draftStorage(), nextId) ?? ""
    setRecovering(soloCourt && loaded ? readTurn(nextId) : null)
    playerActionRef.current = loaded
    setPlayerAction(loaded)
    skipFailedTurnSaveRef.current = true
    setFailedAction(loadFailedTurn(draftStorage(), nextId))
  }, [initialSession.id, soloCourt, harborDraft])

  useEffect(() => {
    if (typeof window === "undefined") return
    if (skipFailedTurnSaveRef.current) {
      skipFailedTurnSaveRef.current = false
      return
    }
    if (failedAction?.text.trim()) {
      saveFailedTurn(draftStorage(), initialSession.id, {
        text: failedAction.text,
        uncertain: failedAction.uncertain,
        narrationCount: failedAction.narrationCount,
      })
      return
    }
    clearFailedTurn(draftStorage(), initialSession.id)
  }, [failedAction, initialSession.id])

  // A hard reload can land between committing the player's action and the
  // narrator reply. Check the log without submitting anything a second time.
  useEffect(() => {
    if (!recovering || isInitializing) return
    let stopped = false
    let loading = false
    const check = () => {
      if (stopped) return
      const status = returningTurn(events, recovering, currentPlayer.id, currentPlayer.character_name, playerAction, Date.now())
      if (status === "checking" || status === "waiting") return
      stopped = true
      markTurn(initialSession.id)
      setRecovering(null)
      const replySaved = savedReplyFollowsAction(events, currentPlayer.id, currentPlayer.character_name, playerAction)
      if (status === "answered" || replySaved) {
        const stored = loadComposerDraft(draftStorage(), initialSession.id)
        if (stored && stored !== playerAction) {
          setPlayerAction(stored)
          return
        }
        clearComposerDraft(draftStorage(), initialSession.id)
        playerActionRef.current = ""
        setPlayerAction("")
        setFailedAction(null)
        setError(null)
      } else {
        clearComposerDraft(draftStorage(), initialSession.id)
        playerActionRef.current = ""
        setPlayerAction("")
        setFailedAction({text: playerAction, uncertain: status !== "failed"})
      }
    }
    check()
    if (stopped) return
    const timer = window.setInterval(async () => {
      check()
      if (stopped || loading) return
      loading = true
      try {
        await loadGameData()
      } finally {
        loading = false
      }
    }, 2000)
    return () => { stopped = true; window.clearInterval(timer) }
  }, [recovering, isInitializing, events, initialSession.id, currentPlayer.id, currentPlayer.character_name, playerAction, loadGameData])

  useEffect(() => {
    if (typeof window === "undefined") return
    if (skipComposerSaveRef.current) {
      skipComposerSaveRef.current = false
      return
    }
    const sessionId = initialSession.id
    const text = playerAction
    const handle = window.setTimeout(() => {
      if (sendInFlightRef.current || isSendingRef.current) return
      if (draftSessionRef.current !== sessionId) return
      saveComposerDraft(draftStorage(), sessionId, text)
    }, COMPOSER_DRAFT_DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [playerAction, turnBusy, initialSession.id])

  useEffect(() => {
    return () => {
      if (typeof window === "undefined") return
      if (sendInFlightRef.current || isSendingRef.current) return
      saveComposerDraft(draftStorage(), draftSessionRef.current, playerActionRef.current)
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    const sync = () => setIsOffline(navigator.onLine === false)
    sync()
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
    }
  }, [])

  // Keep the SSE callback pointed at the latest loadGameData closure.
  // loadGameDataRef is a stable ref object; including it is safe and silences the exhaustive-deps rule.
  useEffect(() => {
    loadGameDataRef.current = loadGameData
  }, [loadGameData, loadGameDataRef])

  const [resumeFailed, setResumeFailed] = useState(false)
  const [exitFailed, setExitFailed] = useState(false)

  const hasOpeningNarration = useMemo(
    () =>
      events.some(
        (e) =>
          e.event_type === "narration" &&
          decodeNarrationMessage(e.message).narration.trim().length > 0,
      ),
    [events],
  )

  const streamOpening = useCallback(async () => {
    narrationBaseline.current = countNarrationEvents(events)
    setStreamingNarration("")
    try {
      const response = await fetch("/api/dm/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: initialSession.id, opening: true }),
      })
      await readDmStream(response, (text) => setStreamingNarration(text))
      await loadGameData()
      setStreamingNarration(null)
    } catch (err) {
      if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) return
      setStreamingNarration(null)
      const message = err instanceof Error ? err.message : ""
      if (message !== STORY_INIT_FAILED) setError("The narrator couldn’t connect. Your adventure is saved.")
    }
  }, [events, initialSession.id, loadGameData])

  const startOrRetryStory = useCallback(async () => {
    setIsInitializing(true)
    setError(null)
    initAttempted.current = true
    try {
      const prep = await invokeServerAction(() => prepareGameStoryOpening(initialSession.id))
      if (prep.hasOpening) {
        await loadGameData()
        return
      }
      await streamOpening()
    } catch (err) {
      if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) return
      const message = err instanceof Error ? err.message : ""
      if (message !== STORY_INIT_FAILED) {
        setError("The narrator couldn’t start the story.")
      }
    } finally {
      setIsInitializing(false)
    }
  }, [initialSession.id, loadGameData, streamOpening])

  // Initialize game
  useEffect(() => {
    if (devThreadFixture) return
    const initGame = async () => {
      if (initAttempted.current) return
      initAttempted.current = true
      setIsInitializing(true)
      try {
        if (initialSession.status === "paused") {
          try {
            await resumeGameSession(initialSession.id)
          } catch {
            setResumeFailed(true)
            return
          }
        }
        let record = parseStoryMemory(initialSession.story_memory)?.courtRecord
        if (soloCourt && !harbor && !record) {
          try {
            record = await restoreCourtRecord(initialSession.id)
            setStoryMemory(prev => prev ? { ...prev, courtRecord: record } : prev)
          } catch {
            setResumeFailed(true)
            return
          }
        }
        const existingEvents = await getGameEvents(initialSession.id)
        const hasNarration = existingEvents.some(
          (e) =>
            e.event_type === "narration" &&
            decodeNarrationMessage(e.message).narration.trim().length > 0,
        )
        if (harbor) {
          await invokeServerAction(() => prepareGameStoryOpening(initialSession.id))
          const raw = await getSessionStoryMemory(initialSession.id)
          setStoryMemory(parseStoryMemory(raw) ?? null)
        } else if (!hasNarration && (!record || record.stage === "invited")) {
          const prep = await invokeServerAction(() => prepareGameStoryOpening(initialSession.id))
          if (!prep.hasOpening) {
            await streamOpening()
            return
          }
        }
        await loadGameData()
      } catch (err) {
        if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) return
        const message = err instanceof Error ? err.message : ""
        if (message !== STORY_INIT_FAILED) {
          setError("The adventure couldn’t load.")
        }
      } finally {
        setIsInitializing(false)
      }
    }
    initGame()
  }, [devThreadFixture, initialSession.id, initialSession.status, initialSession.story_memory, soloCourt, harbor, loadGameData, streamOpening])

  const panel = storyPanel({
    initializing: isInitializing,
    hasNarration: hasOpeningNarration || !!harbor,
    stream: streamingNarration,
    courtStage: storyMemory?.courtRecord?.stage,
  })

  // Real-time updates via SSE (replaces the old 5s poll). The stream pushes
  // new game events and change-only sync frames; each triggers a data refresh
  // through the ref so we don't re-establish the connection on every render.
  const { isConnected: sseConnected, disconnect: disconnectSse } = useGameEvents({
    sessionId: initialSession.id,
    playerToken: currentPlayer?.id || "",
    since: latestEventCursor(events),
    enabled: liveUpdatesEnabled && !isExiting && !isInitializing && !!currentPlayer?.id,
    onEvent: () => loadGameDataRef.current(),
    onSync: (sync) => {
      setCurrentTurnPlayerId((sync as { currentTurnPlayerId?: string | null }).currentTurnPlayerId ?? null)
      loadGameDataRef.current()
    },
  })

  const disconnectSseRef = useRef(disconnectSse)
  useEffect(() => {
    disconnectSseRef.current = disconnectSse
  }, [disconnectSse])

  useEffect(() => {
    if (isExiting) {
      disconnectSseRef.current()
    }
  }, [isExiting])

  const handleSaveAndExit = useCallback(async () => {
    if (isExiting) return
    if (isSending || sendInFlightRef.current || streamingNarration !== null || isInitializing) {
      toast.message("Wait for the current turn to finish before saving.")
      return
    }
    setIsExiting(true)
    setExitFailed(false)
    setLiveUpdatesEnabled(false)
    disconnectSseRef.current()
    try {
      if (!devThreadFixture) {
        let timer: number | undefined
        try {
          await Promise.race([
            pauseGameSession(initialSession.id),
            new Promise<never>((_, reject) => {
              timer = window.setTimeout(() => reject(new Error("SAVE_UNCONFIRMED")), 12000)
            }),
          ])
        } finally {
          window.clearTimeout(timer)
        }
      }
      router.push("/")
    } catch {
      setExitFailed(true)
      setIsExiting(false)
      setLiveUpdatesEnabled(!devThreadFixture)
    }
  }, [devThreadFixture, initialSession.id, isExiting, isSending, isInitializing, streamingNarration, router])

  // Safety net: SSE can silently stall behind some proxies. Poll slowly while
  // connected (30s) as a backstop, faster (5s) when the stream is down.
  // loadGameDataRef is a stable ref object; including it is safe and silences the exhaustive-deps rule.
  useEffect(() => {
    if (devThreadFixture || isInitializing || isExiting) return
    const interval = setInterval(() => loadGameDataRef.current(), sseConnected ? 30000 : 5000)
    return () => clearInterval(interval)
  }, [devThreadFixture, isInitializing, isExiting, sseConnected, loadGameDataRef])

  // The reader may first mount after the prologue. Follow height changes
  // only while pinned, never because sending or a typing frame changed.
  const stickToEndRef = useRef(true)
  const firstSceneShown = useRef(false)
  useEffect(() => {
    if (!logRoot) return
    const viewport = logRoot.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? logRoot
    if (!firstSceneShown.current && hasOpeningNarration) {
      if (stickToEndRef.current && narrationBaseline.current === null) {
        showLatestScene(logRoot)
        stickToEndRef.current = isStoryLogNearEnd(logRoot)
        setPinnedToEnd(stickToEndRef.current)
      }
      firstSceneShown.current = true
    }
    const off = onStoryLogScroll(logRoot, () => {
      const atEnd = isStoryLogNearEnd(logRoot)
      if (stickToEndRef.current === atEnd) return
      stickToEndRef.current = atEnd
      setPinnedToEnd(atEnd)
    })
    const observer = new ResizeObserver(() => {
      if (storyPeekRef.current) {
        showLatestScene(logRoot)
        return
      }
      if (stickToEndRef.current && !isStoryLogNearEnd(logRoot, 1)) scrollStoryLogToEnd(logRoot)
    })
    observer.observe(viewport)
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild)
    return () => { off(); observer.disconnect() }
  }, [logRoot, hasOpeningNarration])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const shortcut = matchGameShortcut({
        key: event.key,
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        isComposing: event.isComposing,
        repeat: event.repeat,
        composerFocused: document.activeElement === inputRef.current,
        submitInFlight: isSendingRef.current || sendInFlightRef.current,
        drawerOpen: mobileDrawerOpen,
      })
      if (!shortcut) return
      if (shortcut.id === "search") {
        event.preventDefault()
        const desktop = window.matchMedia("(min-width: 768px)").matches
        if (desktop) setLeftSidebarOpen(true)
        else {
          setMobileDrawerTab("story")
          setMobileDrawerOpen(true)
        }
        setStorySearchRequest((current) => current + 1)
        return
      }
      if (shortcut.id === "dismiss" && mobileDrawerOpen) {
        event.preventDefault()
        setMobileDrawerOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [mobileDrawerOpen])

  const jumpToLatest = useCallback(() => {
    stickToEndRef.current = true
    setPinnedToEnd(true)
    scrollStoryLogToEnd(logRoot)
  }, [logRoot])
  useEffect(() => {
    if (seenSfxIds.current === null) {
      seenSfxIds.current = new Set(events.map((event) => event.id))
      return
    }
    for (const event of events) {
      if (seenSfxIds.current.has(event.id)) continue
      seenSfxIds.current.add(event.id)
      if (shouldClearD20BannerForLogEvent(event.event_type)) {
        setLiveRoll(null)
      }
      if (event.event_type === "dice_roll") {
        playDiceSfx(prefs.sfxEnabled)
        if (event.dice_data && d20BannerModel(event.dice_data)) {
          const index = events.findIndex((row) => row.id === event.id)
          const storyAfter = events
            .slice(index + 1)
            .some((row) => isStoryAdvancingEventType(row.event_type))
          if (!storyAfter) setLiveRoll(event.dice_data)
        }
      }
      if (
        event.event_type === "level_up" ||
        (event.event_type === "system" && event.message.includes("reached Level"))
      ) {
        playSfx("level_up", prefs.sfxEnabled)
      }
    }
  }, [events, prefs.sfxEnabled])

  useEffect(() => {
    if (optimisticAction) {
      if (liveRoll) setLiveRoll(null)
      return
    }
    const pinned = pinEligibleD20Roll(events)
    if (!pinned) {
      dismissedRollKey.current = null
      if (liveRoll) setLiveRoll(null)
      return
    }
    const lastRollId = [...events].reverse().find((row) => row.event_type === "dice_roll")?.id
    const key = lastRollId ?? `${pinned.results?.[0] ?? pinned.total}:${pinned.total}:${pinned.dc ?? ""}`
    if (dismissedRollKey.current === key) return
    if (liveRoll !== pinned) setLiveRoll(pinned)
  }, [events, liveRoll, optimisticAction])

  const handleBookmarksChange = useCallback((bookmarks: StoryBookmark[]) => {
    setStoryMemory((prev) => (prev ? replaceBookmarks(prev, bookmarks.length > 0 ? bookmarks : undefined) : prev))
  }, [])
  const handlePinnedFactsChange = useCallback((pinnedFacts: PinnedFact[]) => {
    setStoryMemory((prev) =>
      prev ? applyFreshPinnedFacts(prev, pinnedFacts.length > 0 ? pinnedFacts : undefined) : prev,
    )
  }, [])
  const handlePlayerNotesChange = useCallback((playerNotes: string | null) => {
    setStoryMemory((prev) => (prev ? applyFreshPlayerNotes(prev, playerNotes) : prev))
  }, [])
  const handleTurnReactionsChange = useCallback((turnReactions: TurnReactions | undefined) => {
    setStoryMemory((prev) => (prev ? applyFreshTurnReactions(prev, turnReactions ?? null) : prev))
  }, [])
  const canReact = initialSession.owner_user_id === currentPlayer.user_id

  const scene = useMemo(() => worldView(events, currentLocation, storyMemory, currentPlayer.id),
    [events, currentLocation, storyMemory, currentPlayer.id])
  const enemies = scene.foes
  const inCombat = !!scene.enemy && scene.event !== "victory" && scene.event !== "defeat"

  useEffect(() => {
    const candidate = [...events]
      .reverse()
      .find(
        (e) =>
          e.event_type === "narration" ||
          e.event_type === "combat" ||
          e.event_type === "system",
      )
    if (!candidate || candidate.id === lastBossIntroEventId.current) return
    const parsed = parseBossIntroFromMessage(candidate.message)
    if (!parsed) return
    lastBossIntroEventId.current = candidate.id
    setBossIntro(parsed)
    setBossIntroActive(true)
  }, [events])

  // Level up detection
  useEffect(() => {
    const candidate = [...events]
      .reverse()
      .find(
        (e) =>
          e.event_type === "level_up" ||
          (e.event_type === "system" && e.message.includes("reached Level")),
      )
    if (!candidate || candidate.id === lastLevelUpEventId.current) return
    const message = candidate.message
    const level = Number(message.match(/Level (\d+)/)?.[1] ?? 0)
    const hpGain = Number(message.match(/\(\+(\d+) HP\)/)?.[1] ?? 0)
    if (level < 1) return
  lastLevelUpEventId.current = candidate.id
    const base = generateLevelUpReward(level, currentPlayer.character_class || "Fighter")
    setLevelUpReward({ ...base, level, hp_gain: hpGain })
  }, [events, currentPlayer.character_class])


  /**
   * The narration row is saved before the HTTP call returns. A follow-up
   * summary model used to hold that call open, so the tale was on screen
   * while the input stayed locked. When the new narration is in the feed,
   * drop the weaving indicator immediately.
   */
  useEffect(() => {
    if (!shouldClearStreamedNarration(narrationBaseline.current, events)) return
    narrationBaseline.current = null
    setStreamingNarration(null)
    setOptimisticAction(null)
    setIsSending(false)
  }, [events])

  const isMultiplayer = (initialSession.max_players ?? 1) > 1 && allPlayers.length > 1
  const muted = isPlayerMuted(currentPlayer.conditions)

  const refreshQuota = useCallback(async () => {
    try {
      setQuotaView(await getPartyTurnQuota(initialSession.id))
    } catch {
      /* HUD */
    }
  }, [initialSession.id])

  useEffect(() => {
    if (devThreadFixture) return
    void refreshQuota()
    void fetch("/api/billing/offers")
      .then((r) => r.json())
      .then((data) => {
        setBillingOffers({
          plans: data.plans as UpgradePlanCard[],
          pack: data.pack as UpgradePackCard,
        })
      })
      .catch(() => {})
  }, [devThreadFixture, refreshQuota])

  const remainingTurns = useMemo(() => {
    if (!quotaView) return null
    return turnsRemaining({
      used: quotaView.used,
      limit: quotaView.limit,
      credits: quotaView.credits,
    })
  }, [quotaView])

  useEffect(() => {
    if (isGuest) return
    if (!quotaView || quotaView.payer === "host") return
    if (isSending || streamingNarration !== null) return
    const remaining = turnsRemaining({
      used: quotaView.used,
      limit: quotaView.limit,
      credits: quotaView.credits,
    })
    if (!shouldOfferTurnRefill(remaining)) return
    if (turnSheetStorageFailed.current) return
    const key = `eld-turn-sheet:${initialSession.id}:0`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, "1")
    } catch {
      turnSheetStorageFailed.current = true
    }
    setUpgradeOpen(true)
  }, [quotaView, initialSession.id, isGuest, isSending, streamingNarration])

  const releaseFailedDraft = useCallback((text?: string, uncertain = true) => {
    clearComposerDraft(draftStorage(), initialSession.id)
    playerActionRef.current = ""
    setPlayerAction("")
    if (text?.trim()) {
      setFailedAction({
        text,
        uncertain,
        narrationCount: countNarrationEvents(events),
      })
    } else {
      setFailedAction(null)
    }
  }, [events, initialSession.id])

  const applyTurnError = useCallback((err: unknown, restore?: string) => {
    const message = err instanceof Error ? err.message : ""
    if (message === "GUEST_TURN_LIMIT" || message.includes("GUEST_TURN_LIMIT")) {
      releaseFailedDraft()
      setError(null)
      onGuestTurnLimit?.()
      onGuestTurnSettled?.()
      return
    }
    if (restore) releaseFailedDraft(restore, message !== "DM_UNAVAILABLE")
    if (message === "CHARACTER_DEATH") {
      setError("You fell. Your save is still here.")
      return
    }
    if (message === "AI_QUOTA_EXCEEDED") {
      if (isGuest) {
        setError(null)
        onGuestTurnLimit?.()
        onGuestTurnSettled?.()
        return
      }
      if (isMultiplayer && initialSession.owner_user_id !== currentPlayer.user_id) {
        setError(PARTY_HOST_OUT_OF_TURNS)
        return
      }
      setError(null)
      setUpgradeOpen(true)
    } else if (message === "TRAVEL_NOT_READY") {
      setError("Finish the current action, fight, or check before using the tavern door.")
    } else if (message === "PARTY_MUTED") {
      setError(PARTY_MUTED_MESSAGE)
    } else if (message === "PARTY_AGE_REQUIRED") {
      setError(JOIN_AGE_GATE_MESSAGE)
    } else if (message === "AI_SPEND_BREAKER_FREE") {
      setError(SPEND_BREAKER_FREE_MESSAGE)
      return
    } else if (message === "AI_SPEND_BREAKER_GLOBAL") {
      setError(SPEND_BREAKER_GLOBAL_MESSAGE)
      return
    } else if (message === "NOT_YOUR_TURN") {
      setError("It's not your turn yet — wait for your party member to finish their action.")
    } else if (message === "RATE_LIMITED") {
      setError("Slow down, adventurer — too many actions in the last minute.")
    } else if (message === "GUEST_TURN_LIMIT") {
      setError(turnErrorCopy({ code: "GUEST_TURN_LIMIT" }).message)
      onGuestTurnLimit?.()
    } else if (message === "DM_UNAVAILABLE") {
      setError("The Dungeon Master is catching their breath — tap Send to try again.")
    } else if (message === "AI_NOT_CONFIGURED") {
      setError(contentModeErrorMessage("AI_NOT_CONFIGURED") ?? "AI narration isn't configured.")
    } else if (message === "ROLL_IN_PROGRESS") {
      setError("Your roll is saved. The narrator is still responding. If interrupted, continue in a minute.")
    } else if (message === "NO_PENDING_ROLL" || message === "ROLL_ALREADY_RESOLVED") {
      setError("This check has changed. The latest scene is loading.")
      setRightPanelContent(null)
      setMobileDrawerOpen(false)
    } else {
      setError(restore ? "Something went wrong. Tap Send to try again." : "Failed to process roll")
    }
  }, [currentPlayer.user_id, initialSession.id, initialSession.owner_user_id, isGuest, isMultiplayer, onGuestTurnLimit, onGuestTurnSettled, releaseFailedDraft])

  const streamTurn = useCallback(async (
    body: { action?: string; actionId?: string; roll?: boolean; requestId?: string; approach?: ApproachId; exploreAction?: ExploreActionRequest },
    restore?: string,
    opts?: { onRoll?: (roll: DiceRoll) => void; mapClick?: boolean },
  ) => {
    narrationBaseline.current = countNarrationEvents(events)
    setIsSending(true)
    setError(null)
    onGuestTurnSent?.()
    setFailedAction(null)
    pendingTurnRef.current = { body, restore, mapClick: opts?.mapClick }
    setStreamingNarration("")
    if (!body.roll) setLiveRoll(null)
    dmStreamAbortRef.current?.abort()
    const abort = new AbortController()
    dmStreamAbortRef.current = abort
    let queued = ""
    let paint: number | undefined
    const showText = (text: string) => {
      queued = text
      if (text === "") {
        window.clearTimeout(paint)
        paint = undefined
        if (!abort.signal.aborted && narrationBaseline.current !== null) setStreamingNarration("")
        return
      }
      if (paint !== undefined) return
      paint = window.setTimeout(() => {
        paint = undefined
        if (!abort.signal.aborted && narrationBaseline.current !== null) setStreamingNarration(queued)
      }, 75)
    }
    try {
      const response = await fetch("/api/dm/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: initialSession.id, ...body }),
        signal: abort.signal,
      })
      let confirmed = false
      await readDmStream(
        response,
        showText,
        () => {
          confirmed = true
        },
        (roll) => {
          if (d20BannerModel(roll)) setLiveRoll(roll)
          opts?.onRoll?.(roll)
        },
      )
      if (!confirmed) {
        const rows = await getGameEvents(initialSession.id).catch(() => null)
        const landed = !!rows && narrationBaseline.current != null && countNarrationEvents(rows) > narrationBaseline.current
        if (!landed) throw new Error("DM_UNAVAILABLE")
      }
      const loaded = await loadGameData()
      window.clearTimeout(paint)
      if (!loaded) setError("Your turn was saved. Reload to read the reply.")
      setStreamingNarration(null)
      setOptimisticAction(null)
      pendingTurnRef.current = null
      if (typeof window !== "undefined" && (typeof restore === "string" || body.action)) {
        markTurn(initialSession.id)
        clearComposerDraft(draftStorage(), initialSession.id)
        clearPendingTurn(draftStorage(), initialSession.id)
        setFailedAction(null)
      }
      void refreshQuota()
      onGuestTurnSettled?.()
    } catch (err) {
      const transportFailure = isTransportTurnFailure(err instanceof Error ? err.message : String(err ?? ""))
      if (err instanceof Error && err.name === "AbortError") {
        if (restore) setPlayerAction(restore)
        return
      }
      if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) return
      setOptimisticAction(null)
      setStreamingNarration(null)
      const narrationBaselineAtFailure = narrationBaseline.current
      narrationBaseline.current = null
      setIsSending(false)
      const message = err instanceof Error ? err.message : ""
      if (message === "GUEST_TURN_LIMIT" || message.includes("GUEST_TURN_LIMIT")) {
        applyTurnError(err, restore)
        return
      }
      const narrationLandedAfterFailure = await getGameEvents(initialSession.id)
        .then((rows) => narrationBaselineAtFailure != null && countNarrationEvents(rows) > narrationBaselineAtFailure)
        .catch(() => false)
      if (narrationLandedAfterFailure) {
        await loadGameData()
        clearComposerDraft(draftStorage(), initialSession.id)
        playerActionRef.current = ""
        setPlayerAction("")
        setFailedAction(null)
        setError(null)
        pendingTurnRef.current = null
        onGuestTurnSettled?.()
        return
      }
      await loadGameData()
      const raw = await getSessionStoryMemory(initialSession.id).catch(() => null)
      if (raw) setStoryMemory(parseStoryMemory(raw) ?? null)
      if (body.roll) {
        const rows = await getGameEvents(initialSession.id).catch(() => null)
        await loadGameData()
        if (rows && !rollTurn(rows)) {
          setError(null)
          pendingTurnRef.current = null
          return
        }
        if (message === "DM_UNAVAILABLE" || message === "TURN_UNCONFIRMED") {
          setError(classifyPlayTurnFailure({ roll: true, code: message }).message)
          return
        }
      }
      if (message === "GUEST_TURN_LIMIT") {
        clearPendingTurn(draftStorage(), initialSession.id)
        applyTurnError(err, restore)
        return
      }
      if (message === "EXPLORE_REFUSED" || message.startsWith("EXPLORE_REFUSED:")) {
        releaseFailedDraft()
        const reason = message.startsWith("EXPLORE_REFUSED:")
          ? message.slice("EXPLORE_REFUSED:".length).trim()
          : ""
        setError(reason || "That move was refused. You can try something else or travel.")
        return
      }
      if (restore && (!isTransportTurnFailure(message) || message === "DM_UNAVAILABLE")) markTurn(initialSession.id)
      if (restore && isTransportTurnFailure(message)) {
        releaseFailedDraft(restore, transportFailure || message !== "DM_UNAVAILABLE")
      } else if (restore && opts?.mapClick && (message === "AI_QUOTA_EXCEEDED" || message === "RATE_LIMITED")) {
        // A rejected pin click is not a player draft. Keep quota fulfillment's
        // explicit retry, but let the player choose a different destination.
        clearComposerDraft(draftStorage(), initialSession.id)
        if (message !== "AI_QUOTA_EXCEEDED") pendingTurnRef.current = null
        applyTurnError(err)
      } else {
        applyTurnError(err, restore)
      }
    } finally {
      window.clearTimeout(paint)
      if (dmStreamAbortRef.current === abort) {
        dmStreamAbortRef.current = null
      }
      if (narrationBaseline.current != null) {
        setIsSending(false)
      }
      void refreshQuota()
      onGuestTurnSettled?.()
    }
  }, [applyTurnError, events, initialSession.id, loadGameData, onGuestTurnSent, onGuestTurnSettled, refreshQuota, releaseFailedDraft])

  const dismissPendingRollPanel = useCallback(() => {
    setRightPanelContent(panel => panel === "dice" ? null : panel)
  }, [])

  const continueCheck = useCallback(async (onRoll?: (roll: DiceRoll) => void) => {
    if (!check || isSending || rollInFlightRef.current || sendInFlightRef.current) return
    if (!check.saved && prefs.sfxEnabled) unlockSfx()
    rollInFlightRef.current = true
    try {
      await streamTurn({ roll: true, requestId: check.requestId }, undefined, { onRoll })
    } finally {
      rollInFlightRef.current = false
      dismissPendingRollPanel()
    }
  }, [check, isSending, prefs.sfxEnabled, streamTurn, dismissPendingRollPanel])

  const executePendingRoll = useCallback(() => new Promise<DiceRoll>((resolve, reject) => {
    // An error before the first roll event must also stop the animation.
    void continueCheck(resolve).then(() => reject(new Error("NO_ROLL")), reject)
  }), [continueCheck])

  const handleDiceRoll = useCallback(
    async (_result?: { expression: string; dice: { value: number }[]; total: number }) => {
      // Flavor dice in the panel do not resolve the DM's pending check.
    },
    [],
  )

  const prefillCompanionPrompt = useCallback((prompt: string) => {
    if (playerActionRef.current.trim() && playerActionRef.current !== prompt) {
      toast.message("Your draft is still in the action field. Clear it before choosing a suggestion.")
      return
    }
    setToolsOpen(false)
    returnFocusToComposer.current = true
    setPlayerAction(prompt)
    setMobileDrawerOpen(false)
    inputRef.current?.focus()
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
  }, [])

  const scrollTranscriptMessage = useCallback((id: string) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let node: Element | null = null
    try {
      if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
        node = document.querySelector(`[data-message-id="${CSS.escape(id)}"]`)
      }
    } catch {
      node = null
    }
    if (!node) {
      for (const candidate of document.querySelectorAll("[data-message-id]")) {
        if (candidate.getAttribute("data-message-id") === id) {
          node = candidate
          break
        }
      }
    }
    node?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })
  }, [])

  const jumpToTranscriptMessage = useCallback((messageId: string) => {
    returnFocusToComposer.current = false
    setMobileDrawerOpen(false)
    setTranscriptJump((current) => {
      const next = { id: messageId, token: (current?.token ?? 0) + 1 }
      transcriptJumpRef.current = next
      return next
    })
  }, [])

  useEffect(() => {
    if (!transcriptJump) return
    const id = transcriptJump.id
    const frame = window.requestAnimationFrame(() => {
      scrollTranscriptMessage(id)
    })
    const timer = window.setTimeout(() => {
      setTranscriptJump((current) => {
        if (current?.id !== id) return current
        if (transcriptJumpRef.current?.id === id) transcriptJumpRef.current = null
        return null
      })
    }, TRANSCRIPT_HIGHLIGHT_MS)
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [transcriptJump, scrollTranscriptMessage])

  const handleSendAction = useCallback(
    async (actionText?: string, mapClick = false) => {
      if (muted) {
        setError(PARTY_MUTED_MESSAGE)
        return
      }
      if (isWaitingForRoll) {
        setError("Finish the check above to continue your story.")
        return
      }
      const action = (actionText ?? playerActionRef.current).trim()
      if (!action || isSending || isInitializing || sendInFlightRef.current) return
      if (failedAction && action === failedAction.text && typeof failedAction.narrationCount === "number") {
        try {
          const rows = await getGameEvents(initialSession.id)
          if (countNarrationEvents(rows) > failedAction.narrationCount) {
            setFailedAction(null)
            setOptimisticAction(null)
            await loadGameData()
            onGuestTurnSettled?.()
            return
          }
        } catch {
          // The retry send below is the fallback when the log cannot be read.
        }
      }
      if (prefs.sfxEnabled) unlockSfx()
      sendInFlightRef.current = true
      // Preserve fast submissions too, before the normal debounce can run.
      saveComposerDraft(draftStorage(), initialSession.id, action)
      const pending = loadPendingTurn(draftStorage(), initialSession.id)
      const actionId =
        failedAction?.text === action && failedAction.actionId
          ? failedAction.actionId
          : pending?.text === action
            ? pending.actionId
            : newClientActionId()
      savePendingTurn(draftStorage(), initialSession.id, { actionId, text: action, uncertain: false })
      if (soloCourt) markTurn(initialSession.id, events)
      setPlayerAction("")
      setLiveRoll(null)
      setOptimisticAction(action)
      try {
        await streamTurn({ action, actionId, approach: approach ?? undefined }, action, { mapClick })
      } finally {
        sendInFlightRef.current = false
      }
    },
    [muted, isWaitingForRoll, playerAction, isSending, isInitializing, streamTurn, prefs.sfxEnabled, approach, initialSession.id, soloCourt, events, failedAction, loadGameData, onGuestTurnSettled],
  )

  const rollBannerModel = liveRoll ? d20BannerModel(liveRoll) : null
  const dismissRollBanner = useCallback(() => {
    const lastRollId = [...events].reverse().find((row) => row.event_type === "dice_roll")?.id
    if (lastRollId) dismissedRollKey.current = lastRollId
    else if (liveRoll) {
      dismissedRollKey.current = `${liveRoll.results?.[0] ?? liveRoll.total}:${liveRoll.total}:${liveRoll.dc ?? ""}`
    }
    setLiveRoll(null)
  }, [events, liveRoll])

  const handleCastSpell = (spell: string) => {
    handleSendAction(`I cast ${spell}!`)
    setRightPanelContent(null)
  }

  const refreshStoryMemory = useCallback(async () => {
    try {
      const raw = await getSessionStoryMemory(initialSession.id)
      setStoryMemory(parseStoryMemory(raw) ?? null)
    } catch {
      /* optional */
    }
  }, [initialSession.id])

  const rewindVisible = useMemo(
    () =>
      initialSession.max_players === 1 &&
      allPlayers.length === 1 &&
      !rewindAlreadySpent(storyMemory) &&
      initialSession.owner_user_id === currentPlayer.user_id &&
      events.some((e) => e.event_type === "player_action"),
    [
      initialSession.max_players,
      initialSession.owner_user_id,
      allPlayers.length,
      storyMemory,
      currentPlayer.user_id,
      events,
    ],
  )

  const handleRewound = useCallback(
    async (removedEventIds: string[]) => {
      setEvents((prev) => prev.filter((e) => !removedEventIds.includes(e.id)))
      await reloadFromScratch()
      const raw = await getSessionStoryMemory(initialSession.id)
      setStoryMemory(parseStoryMemory(raw) ?? null)
      router.refresh()
    },
    [initialSession.id, reloadFromScratch, router, setEvents],
  )

  useEffect(() => {
    if (!devThreadFixture) void refreshStoryMemory()
  }, [devThreadFixture, events, refreshStoryMemory])

  useEffect(() => {
    if (!storyMemory) return
    if (!bondSnapshotReady.current) {
      bondSnapshotReady.current = true
      prevStoryMemoryRef.current = storyMemory
      return
    }
    const prev = prevStoryMemoryRef.current
    if (prev) {
      const deltas = diffBonds(prev, storyMemory)
      const positive = deltas.filter((d) => d.next > d.previous)
      setBondDeltas(positive)
      setBondWordNotes(diffBondWordNotes(prev, storyMemory).slice(0, 3))
    }
    prevStoryMemoryRef.current = storyMemory
  }, [storyMemory])

  const handleToggleEquip = useCallback(async (itemId: string, equipped: boolean) => {
    try {
      await setItemEquipped(initialSession.id, itemId, equipped)
      await loadGameData()
    } catch {
      setError("Failed to update item equip state")
    }
  }, [initialSession.id, loadGameData])

  const handleUseItem = useCallback(
    async (itemId: string) => {
      try {
        const { message, used } = await consumeInventoryItem(initialSession.id, itemId)
        if (used) toast.success(message)
        else toast.info(message)
        await loadGameData()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not use item")
      }
    },
    [initialSession.id, loadGameData],
  )

  const handleDropItem = useCallback(
    async (itemId: string) => {
      try {
        await dropInventoryItem(initialSession.id, itemId)
        await loadGameData()
      } catch {
        setError("Failed to drop item")
      }
    },
    [initialSession.id, loadGameData],
  )

  const discoveredLocations = useMemo(
    () => buildDiscoveredLocations({ memory: readerMemory, playerLocation: currentLocation }),
    [readerMemory, currentLocation],
  )

  const bondStages = useMemo(() => {
    const stages: Record<string, RomanceStage> = {}
    if (!storyMemory) return stages
    for (const row of [...storyMemory.companions, ...storyMemory.npcs]) {
      stages[row.id] = row.stage ?? "stranger"
    }
    return stages
  }, [storyMemory])

  const roomLocationId = useMemo(
    () => resolveLocationId(readerMemory?.scene.where ?? currentLocation),
    [readerMemory?.scene.where, currentLocation],
  )

  const milestoneNpc = useMemo(
    () => (storyMemory ? findRomanceMilestoneNpc(storyMemory) : null),
    [storyMemory],
  )

  const handleStoryItemUse = useCallback(
    async (storyItemId: string) => {
      try {
        const { message, usedUp } = await consumeStoryItem(initialSession.id, storyItemId)
        if (usedUp) toast.success(message)
        else toast.info(message)
        await loadGameData()
        await refreshStoryMemory()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not use item")
      }
    },
    [initialSession.id, loadGameData, refreshStoryMemory],
  )

  const handleStoryItemGift = useCallback(
    async (storyItemId: string, npcId: string) => {
      try {
        const { reaction } = await giveStoryItem(initialSession.id, storyItemId, npcId)
        toast.success(reaction)
        await loadGameData()
        await refreshStoryMemory()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not give gift")
      }
    },
    [initialSession.id, loadGameData, refreshStoryMemory],
  )

  const travelPrefillDisabled = isSending || isInitializing || isWaitingForRoll || muted
  const unsentDraftBlocksTravel = failedAction
    ? false
    : composerDraftBlocksTravel(playerAction, null)
  const mapBlocked = travelPrefillDisabled || unsentDraftBlocksTravel || streamingNarration !== null ||
    (!!currentTurnPlayerId && currentTurnPlayerId !== currentPlayer.id)
  const travelBlockedCopy = travelBlockMessage({
    draft: playerAction,
    failedDraft: failedAction?.text,
    pendingRoll: isWaitingForRoll,
    busy: mapBlocked && !isWaitingForRoll && !unsentDraftBlocksTravel,
  })

  const locationChipDisabled =
    mapBlocked || isSending || streamingNarration !== null || isWaitingForRoll

  const prefillComposer = (placeName: string) => {
    if (mapBlocked) return
    setPlayerAction(travelPrefill(placeLabel(placeName)))
    setJourney(undefined)
    setMobileDrawerOpen(false)
    const sheetOpen =
      rightPanelContent != null && typeof window !== "undefined" && window.innerWidth < 768
    setRightPanelContent(null)
    if (sheetOpen) {
      focusComposerAfterPanelClose.current = true
      return
    }
    inputRef.current?.focus()
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
  }

  // The campaign row is the source of truth. localStorage alone used to light
  // the switch while the model stayed in standard mode.
  useEffect(() => {
    setNsfwMode(initialSession.content_mode === "mature")
  }, [initialSession.content_mode, setNsfwMode])

  const persistMature = useCallback(
    async (enabled: boolean) => {
      setModeBusy(true)
      try {
        const result = await setSessionContentMode(initialSession.id, enabled)
        if (!result.ok) {
          toast.error(contentModeErrorMessage(result.code) ?? "Couldn't update mature mode.")
          return
        }
        setNsfwMode(enabled)
        toast.success(enabled ? "Mature mode is on. The next narration follows it."
          : "Mature mode is off. The story stays as it was.")
      } catch {
        toast.error("Couldn't confirm the narrator mode. Reload to check the saved setting.")
      } finally {
        setModeBusy(false)
      }
    },
    [initialSession.id, setNsfwMode],
  )

  // Toggle the mature-mode flag. Turning it on always asks for an 18+ confirmation;
  // the server still refuses unless the account's date of birth says so.
  const confirmAgeVerification = useCallback(() => {
    setShowAgeVerification(false)
    void persistMature(true)
  }, [persistMature])

  const matureCraft = storyMemory?.player.craft ?? DEFAULT_MATURE_CRAFT

  const persistCraft = useCallback(
    async (craft: MatureCraft): Promise<boolean> => {
      const result = await setMatureCraft(initialSession.id, craft)
      if (!result.ok) {
        toast.error(contentModeErrorMessage(result.code) ?? "Couldn't update that setting.")
        return false
      }
      setStoryMemory((prev) => {
        const base = prev ?? parseStoryMemory(null)
        if (!base) return prev
        return { ...base, player: { ...base.player, craft } }
      })
      void refreshStoryMemory()
      return true
    },
    [initialSession.id, refreshStoryMemory],
  )

  // Toggle a desktop tool panel (clicking the active panel closes it).
  const handleSelectPanel = useCallback((panel: RightPanel) => {
    setRightPanelContent((current) => (current === panel ? null : panel))
  }, [])

  // Derive player spells from currentPlayer.spells (JSONB: string[] or stringified string[])
  const playerSpells: string[] = (() => {
    const raw = currentPlayer.spells
    if (!raw) return []
    if (Array.isArray(raw)) return raw as string[]
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed as string[] : []
      } catch {
        return []
      }
    }
    return []
  })()

  const hpPercent = Math.round((currentPlayer.hit_points / currentPlayer.max_hit_points) * 100)
  // armor_class is already the full AC (armor base + shield + Dex, from
  // startingArmorClass). Equipped armor_bonus values are those base numbers,
  // not extra bonuses, so adding them again showed AC 36 for chain mail.
  const effectiveAC = currentPlayer.armor_class

  // Append the optimistic echo of the player's own action (cleared once the
  // real event is persisted) so the feed feels instant.
  const showOptimisticAction =
    optimisticAction != null &&
    !hasPersistedPlayerAction(events, currentPlayer.id, optimisticAction, currentPlayer.character_name)

  const displayEvents: GameEvent[] = showOptimisticAction
    ? [
        ...events,
        {
          id: "optimistic-pending",
          session_id: initialSession.id,
          player_id: currentPlayer.id,
          event_type: "player_action",
          message: formatPlayerActionMessage(currentPlayer.character_name, optimisticAction),
          created_at: new Date().toISOString(),
          dice_data: null,
        } as unknown as GameEvent,
      ]
    : events

  const transcriptMessages: TranscriptSearchMessage[] = displayEvents.map((event) => ({
    id: event.id,
    eventType: event.event_type,
    message: event.message,
    playerId: event.player_id,
  }))
  const timelineMessages: ChapterTimelineMessage[] = displayEvents.map((event) => ({
    id: event.id,
    eventType: event.event_type,
    message: event.message,
    diceData: event.dice_data,
  }))
  const bookmarkedIds = storyMemory?.bookmarks?.map((row) => row.eventId) ?? []

  const quickGlance = buildQuickGlance({
    memory: storyMemory,
    items: inventory,
    spells: playerSpells,
  })

  // Multiplayer presence: whose turn is it (only meaningful with >1 seat).
  const turnPlayer = currentTurnPlayerId
    ? allPlayers.find((p) => p.id === currentTurnPlayerId)
    : null
  const isMyTurn = !currentTurnPlayerId || currentTurnPlayerId === currentPlayer.id
  const courtBlocked = travelPrefillDisabled || !isMyTurn || streamingNarration !== null
  function returnToStory() {
    requestAnimationFrame(() => inputRef.current?.focus())
  }
  function draftCourt(prompt: string) {
    if (courtBlocked || playerAction) return
    setPlayerAction(prompt)
    returnToStory()
  }

  const character = characterMetaFromConditions(currentPlayer.conditions)
  const openingPage = !hasOpeningNarration && harbor?.step === 0 ? arrivalAt(currentLocation) : undefined
  const arriving = !!openingPage && !isInitializing && !check && !inCombat
  const exploreLocationId = useMemo(
    () => resolveExploreBoardLocationId(readerMemory, currentLocation),
    [readerMemory, currentLocation],
  )
  const exploreScene = exploreLocationId ? exploreScenesByLocationId?.[exploreLocationId] : undefined
  const world2dBoard = useMemo(
    () => resolveWorld2dBoard(readerMemory, currentLocation, exploreLocationId, exploreScenesByLocationId),
    [readerMemory, currentLocation, exploreLocationId, exploreScenesByLocationId],
  )
  const world2dRegionId = world2dBoard.regionId
  const world2dScene = world2dBoard.scene
  const world2dFallbackLocation = world2dBoard.fallbackLocation
  useEffect(() => {
    warnWorld2dBoardFallback(world2dFallbackLocation)
  }, [world2dFallbackLocation])
  const missingScenes = exploreScenesByLocationId &&
    LOCATIONS.some(({ id }) => !exploreScenesByLocationId[id])

  const submitExploreTurn = useCallback(
    async (exploreRequest: ExploreActionRequest, hint: string) => {
      if (muted || isWaitingForRoll || isSending || isInitializing) return
      setOptimisticAction(hint)
      await streamTurn({ action: hint, exploreAction: exploreRequest }, hint)
    },
    [isInitializing, isSending, isWaitingForRoll, muted, streamTurn],
  )

  const travelFromMap = (placeName: string) => {
    const destinationId = resolveLocationId(placeName)
    if (destinationId && exploreLocationId && exploreScene && destinationId !== exploreLocationId) {
      void submitExploreMapTravel(destinationId, "walk")
      return
    }
    prefillComposer(placeName)
  }

  const submitExploreMapTravel = useCallback(
    async (to: LocationId, mode: "walk" | "fast") => {
      if (!exploreLocationId || !exploreScene || mapBlocked || isOffline) return
      const mem = readerMemory as Record<string, unknown> | null | undefined
      const exploreState = parseExploreState(mem?.explore)
      const clock = mem ? readWorldClock(mem) : { time: "afternoon" as const }
      const questFlags =
        mem?.questFlags && typeof mem.questFlags === "object"
          ? (mem.questFlags as Record<string, boolean | string | number>)
          : {}
      const { request, hint } = buildMapTravelExploreRequest({
        sessionId: initialSession.id,
        fromLocationId: exploreLocationId,
        toLocationId: to,
        mode,
        clientTurn: 0,
        fromScene: exploreScene,
      })
      setRightPanelContent(null)
      setMobileDrawerOpen(false)
      await submitExploreTurn(request, hint)
    },
    [
      exploreLocationId,
      exploreScene,
      initialSession.content_mode,
      initialSession.id,
      isOffline,
      mapBlocked,
      nsfwMode,
      readerMemory,
      submitExploreTurn,
    ],
  )

  const position = useMemo(() => canvasPosition(currentLocation), [currentLocation])
  const prize = scene.loot ? inventory.find(item => item.player_id === currentPlayer.id &&
    item.quantity > 0 && scene.loot?.includes(item.item_name))?.item_name : undefined
  const canvas = !isInitializing && (hasOpeningNarration || harbor) && (!scene.enemy || scene.enemy.current_hp <= 0) && position
  useEffect(() => {
    storyPeekRef.current = Boolean(canvas && !reading)
  }, [canvas, reading])
  const hasWorld2dMap = Boolean(world2dRegionId && regionMapUrl(world2dRegionId))
  // Some custom settings have no illustrated-map pin. The 2D Harbor fallback
  // still needs a canvas, while retaining the other opening and combat gates.
  const world2dCanvas = Boolean(canvas) || Boolean(
    world2dFallbackLocation &&
    !isInitializing &&
    (hasOpeningNarration || harbor) &&
    (!scene.enemy || scene.enemy.current_hp <= 0)
  )
  const useWorld2D = Boolean(
    world2dKillSwitchOn && world2dCanvas && world2dRegionId && world2dScene && hasWorld2dMap,
  )
  const sceneCompanion = scene.companion ?? openingPage?.companion ?? (!hasOpeningNarration && harbor ?
    scene.place === "tavern" ? "Miri" : scene.place === "tower" ? "Orren Vale" :
      harbor.step === 0 ? "Ysra Venn" : harbor.ally.name : undefined)
  const travelOnCanvas = (name: string) => {
    if (mapBlocked || isOffline || sendInFlightRef.current) return
    setJourney(undefined)
    void handleSendAction(travelPrefill(name), true)
  }
  const rewindControl = <RewindLastTurnButton
    sessionId={initialSession.id}
    visible={rewindVisible}
    disabled={isSending || isInitializing}
    onRewound={handleRewound}
  />
  const characterLook = character ? formatAppearanceForPrompt(character) : undefined

  // Loot and system notes can follow the DM. A newer player action,
  // check or combat beat retires the previous decision immediately.
  const openingChoices =
    readOpeningChoices(currentLocation).length > 0
      ? readOpeningChoices(currentLocation)
      : readOpeningChoices(scene.location)
  const turnZero = countPlayerActions(events) === 0
  let suggestions: readonly string[] =
    turnZero && openingChoices.length > 0 ? openingChoices : (openingPage?.ideas ?? [])
  if (!(turnZero && openingChoices.length > 0)) {
    for (let i = events.length - 1; i >= 0; i--) {
      const row = events[i]
      if (row.event_type === "narration") {
        const playable = playableNarration(row.message)
        suggestions = playable.choices
        if (suggestions.length < 2 && !parseRollRequest(playable.narration)) {
          suggestions = ensurePlayableChoices([...suggestions], { narration: playable.narration })
        }
        break
      }
      if (["player_action", "dice_roll", "combat"].includes(row.event_type)) {
        suggestions = []
        break
      }
    }
  }

  const extraActions = <>
    {onQuest && harbor ? (
      <button type="button" className="min-h-11 inline-flex items-center gap-1 text-primary text-sm"
        disabled={courtBlocked} onClick={() => {
          saveComposerDraft(draftStorage(), initialSession.id, playerAction)
          onQuest(playerAction)
        }}><Map aria-hidden className="size-4" /> Map</button>
    ) : storyMemory?.tideglass && (
      <CourtThreads
        save={storyMemory.tideglass}
        blocked={courtBlocked}
        hasDraft={unsentDraftBlocksTravel}
        onDraft={draftCourt}
        onReturn={returnToStory}
      />
    )}
    <button type="button" className="inline-flex min-h-11 items-center gap-1 text-sm" onClick={() => setRightPanelContent("dice")}>
      <Dice6 aria-hidden className="size-4"/> Dice
    </button>
  </>
  const actionButtons = !!suggestions.length && !check && !isInitializing && !isSending && streamingNarration === null && !optimisticAction && (
    <div role="group" aria-label="Scene actions" className={play.moves}>
      {suggestions.map((choice, index) => (
        <button key={index} type="button" disabled={courtBlocked || mapBlocked || isOffline}
          onClick={() => void handleSendAction(parseStakedChoice(choice, index).text)}>
          {parseStakedChoice(choice, index).text}
        </button>
      ))}
    </div>
  )

  const openedStoryOnLoad = useRef(false)
  useEffect(() => {
    if (openedStoryOnLoad.current || isInitializing) return
    if (!shouldOpenStoryOnLoad()) {
      openedStoryOnLoad.current = true
      return
    }
    if (!hasOpeningNarration && !harbor) return
    openedStoryOnLoad.current = true
    setReading(true)
  }, [harbor, hasOpeningNarration, isInitializing])

  useEffect(() => {
    if (canvas && streamingNarration) setReading(true)
  }, [canvas, streamingNarration])

  useEffect(() => {
    const openStory = () => {
      const mobile =
        window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 390
      // On a phone the expanded story sheet covers the map. Keep the sheet
      // collapsed so the NPC dialogue panel stays on screen.
      if (!mobile) setReading(true)
    }
    window.addEventListener("eldoria-world2d-talk", openStory)
    return () => window.removeEventListener("eldoria-world2d-talk", openStory)
  }, [])

  useEffect(() => {
    if (isGuest && guestTurnsUsed >= GUEST_TURN_CAP) setReading(true)
  }, [guestTurnsUsed, isGuest])

  useEffect(() => {
    if (!logRoot) return
    const frame = window.requestAnimationFrame(() => {
      if (canvas && !reading) {
        showLatestScene(logRoot)
        const viewport = logRoot.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? logRoot
        const proses = viewport.querySelectorAll<HTMLElement>('[data-story-event="narration"] .story-prose')
        const prose = proses[proses.length - 1]
        if (prose) {
          viewport.scrollTop += prose.getBoundingClientRect().top - viewport.getBoundingClientRect().top
        }
        return
      }
      if (streamingNarration || (turnBusy && !streamingNarration)) {
        scrollStoryLogToEnd(logRoot)
        stickToEndRef.current = true
        setPinnedToEnd(true)
        return
      }
      revealLatestNarration(logRoot)
      const atEnd = isStoryLogNearEnd(logRoot)
      stickToEndRef.current = atEnd
      setPinnedToEnd(atEnd)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [canvas, reading, logRoot, events, streamingNarration, turnBusy])

  const openQuestJournal = useCallback(() => {
    setJournalTabRequest("quests")
    setJournalTabNonce((n) => n + 1)
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      setMobileDrawerTab("story")
      setMobileDrawerOpen(true)
    } else {
      setRightPanelContent(null)
      setLeftSidebarOpen(true)
      window.setTimeout(() => {
        const journal = document.getElementById("play-journal")
        const viewport = journal?.closest("[data-slot='scroll-area']")?.querySelector<HTMLElement>("[data-slot='scroll-area-viewport']")
        if (!journal || !viewport) return
        viewport.scrollTop += journal.getBoundingClientRect().top - viewport.getBoundingClientRect().top
      }, 320)
    }
  }, [])

  const handlePlayDock = useCallback(
    (action: PlayDockAction) => {
      if (action.kind === "focus-play") {
        setMobileDrawerOpen(false)
        setRightPanelContent(null)
        setReading(false)
        inputRef.current?.focus()
        return
      }
      if (action.kind === "drawer") {
        setMobileDrawerTab(action.tab)
        setJournalTabRequest(action.journalTab ?? null)
        if (action.journalTab) setJournalTabNonce((n) => n + 1)
        setMobileDrawerOpen(true)
        return
      }
      setMobileDrawerOpen(false)
      handleSelectPanel(action.panel === "inventory" ? "inventory" : action.panel)
    },
    [handleSelectPanel],
  )

  const exploreBoardMount =
    canvas && exploreScene ? (
      <ExploreBoardMount
        key={exploreScene.locationId}
        className="h-full w-full"
        sessionId={initialSession.id}
        scene={exploreScene}
        scenesByLocationId={exploreScenesByLocationId}
        storyMemory={readerMemory as Record<string, unknown> | null}
        harborLook={character?.harborLook}
        ancestry={character?.appearance?.lineage}
        allowMature={initialSession.content_mode === "mature" && nsfwMode}
        disabled={isSending || isWaitingForRoll || muted}
        persistProgress={!devThreadFixture}
        playerGold={currentPlayer.gold}
        viewMode={sceneView}
        hideSceneChrome
        onViewModeChange={(mode) => {
          setSceneView(mode)
          if (mode === "read") setReading(false)
        }}
        onSubmitExploreTurn={submitExploreTurn}
      />
    ) : null

  const world2dView =
    useWorld2D && world2dScene && world2dRegionId ? (
      <WorldView2D
        key={world2dRegionId}
        className="h-full w-full"
        sessionId={initialSession.id}
        regionId={world2dRegionId}
        scene={world2dScene}
        exploreScenesByLocationId={exploreScenesByLocationId ?? {}}
        storyMemory={readerMemory as Record<string, unknown> | null}
        harborLook={character?.harborLook}
        ancestry={character?.appearance?.lineage}
        allowMature={initialSession.content_mode === "mature" && nsfwMode}
        disabled={isSending || isWaitingForRoll || muted}
        persistProgress={!devThreadFixture}
        onSubmitExploreTurn={submitExploreTurn}
        fallback={exploreBoardMount}
      />
    ) : undefined

  const worldViewport =
    exploreBoardMount ??
    (canvas ? (
      <WorldCanvas
        area={canvas.area}
        id={canvas.id}
        location={currentLocation}
        hero={currentPlayer.character_name || "Hero"}
        look={character?.harborLook}
        ancestry={character?.appearance?.lineage}
        companion={sceneCompanion}
        together={scene.together}
        item={prize}
        busy={isSending}
        blocked={mapBlocked || isOffline}
        hasDraft={unsentDraftBlocksTravel}
        travel={travelOnCanvas}
        speak={(name) => draftCourt(`${name}, `)}
      />
    ) : null)

  const narrationPeekLabel =
    streamingNarration ? "DM is narrating…" : turnBusy ? "Waiting for DM…" : "Story"

  const adventureLogCard = (
    <Card
      className={cn(
        play.reader,
        "h-full flex flex-col py-0 gap-0 border-0 bg-transparent shadow-none overflow-hidden rounded-none",
      )}
    >
      <CardContent
        className={cn(
          "flex-1 min-h-0 p-0 relative",
          !pinnedToEnd && displayEvents.length > 1 && "pt-14",
        )}
      >
        {panel === "loading" ? (
          <NarrationSkeleton label="Summoning your first scene…" />
        ) : harbor && !hasOpeningNarration && !streamingNarration && !optimisticAction ? (
          <article className={play.firstPage} aria-label={placeLabel(currentLocation)} tabIndex={0}>
            <div>
              <h2>{placeLabel(currentLocation)}</h2>
              <p>
                {openingPage?.scene ??
                  (scene.place === "tavern"
                    ? "Miri raises a glass lantern. Something moves inside the mirror behind the bar."
                    : currentLocation === harbor.place
                      ? harbor.scene
                      : "You have time to explore before the next bell.")}
              </p>
              {(openingPage || currentLocation === harbor.place) && (
                <blockquote>
                  {openingPage && <strong>{openingPage.companion}</strong>}
                  {openingPage?.dialogue ?? harbor.dialogue}
                </blockquote>
              )}
            </div>
          </article>
        ) : panel === "return" ? (
          <CourtReturn
            blocked={courtBlocked || !!playerAction}
            draft={draftCourt}
            onReturn={returnToStory}
          />
        ) : panel === "retry" ? (
          <div className="flex flex-col items-center justify-center gap-4 p-4 h-full overflow-y-auto text-center">
            <p className="text-sm text-muted-foreground max-w-xs">
              Your save is safe. Try loading the opening scene again.
            </p>
            <Button type="button" className="min-h-11" onClick={() => void startOrRetryStory()}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            <NarrationPanel
              events={displayEvents}
              isLoading={turnBusy && !streamingNarration}
              streamingText={streamingNarration}
              ref={setLogRoot}
              enableVoice={gameSettings.enableVoice}
              enableImages={gameSettings.enableImages}
              characterLook={characterLook}
              currentPlayer={currentPlayer}
              sceneLocation={currentLocation}
              hasLivingScene={hasOpeningNarration && !isInitializing}
              sessionId={initialSession.id}
              bookmarks={storyMemory?.bookmarks ?? []}
              onBookmarksChange={handleBookmarksChange}
              onChoiceSelect={(choice) => void handleSendAction(parseStakedChoice(choice, 0).text)}
              choices={[...suggestions]}
              highlightedMessageId={transcriptJump?.id ?? null}
              canReact={canReact}
              turnReactions={storyMemory?.turnReactions}
              onTurnReactionsChange={handleTurnReactionsChange}
              allowStoryShare={initialSession.content_mode !== "mature" && !nsfwMode}
              canPublishShareMoment={canPublishShareMoment}
              campaignTitle={campaignCardDisplayTitle({
                name: initialSession.name || "",
                characterName: currentPlayer.character_name,
                scenarioLabel: placeLabel(readerMemory?.scene.where ?? currentPlayer.location ?? ""),
              })}
              worldName={heroCard.realmTitle}
              bondLine={
                harbor && scene.companion && !visibleBondLine(storyMemory)?.startsWith(scene.companion)
                  ? null
                  : visibleBondLine(storyMemory)
              }
            />
            {!streamingNarration &&
              !isWaitingForRoll &&
              !inCombat &&
              bondWordNotes.map((note) => (
                <BondChangeNote
                  key={note.id}
                  name={note.name}
                  meter={note.meter}
                  direction={note.direction}
                />
              ))}
            {!streamingNarration &&
              !isWaitingForRoll &&
              !inCombat &&
              milestoneNpc &&
              storyMemory?.scene.beat === "quiet" && (
                <MilestoneCard
                  npcName={milestoneNpc.name}
                  onLeanIn={() => void handleSendAction("Lean in")}
                  onNotYet={() => void handleSendAction("Not yet")}
                  onFriendship={() => void handleSendAction("Keep this a friendship")}
                />
              )}
            <JumpToLatestPill
              visible={!pinnedToEnd && displayEvents.length > 1}
              onJump={jumpToLatest}
            />
          </>
        )}
      </CardContent>
    </Card>
  )

  if (resumeFailed || exitFailed || isExiting) {
    return (
      <main className={cn(play.ink, play.recovery)}>
        <h1 className="font-display text-2xl" role="status">
          {isExiting ? "Closing your tale…" : resumeFailed ? "Couldn’t resume this tale" : "Couldn’t confirm the save"}
        </h1>
        {!isExiting && (
          <>
            <p>Check your connection. Reopen the tale to see the last saved turn.</p>
            <button className="min-h-11 rounded-full bg-primary text-primary-foreground" onClick={() => window.location.reload()}>Reopen tale</button>
            <Link className="min-h-11 text-center underline" href="/">Return to lobby</Link>
          </>
        )}
      </main>
    )
  }

  return (
    <CourtProgress
      save={storyMemory?.tideglass}
      record={storyMemory?.courtRecord}
      events={events}
      hero={currentPlayer.character_name ?? null}
      playerId={currentPlayer.id}
    >
    <div className={cn(play.ink, arriving || canvas ? play.firstViewport : "min-h-dvh", "flex h-[var(--app-height,100dvh)] max-w-[100vw] overflow-hidden", isGuest && shouldShowGuestSavePrompt({ isGuest, guestTurnsUsed, dismissed: guestSavePromptDismissed }) && "pb-[7.25rem]")}>
      {/* ── Age Verification Modal ── */}
      <AgeVerificationModal
        open={showAgeVerification}
        onOpenChange={setShowAgeVerification}
        onConfirm={confirmAgeVerification}
      />

      {/* ══════════════════════════════════════
          DESKTOP LEFT SIDEBAR (hidden on mobile)
         ══════════════════════════════════════ */}
      <GameSidebar
        open={leftSidebarOpen}
        currentPlayer={currentPlayer}
        allPlayers={allPlayers}
        inventory={inventory}
        effectiveAC={effectiveAC}
        playerSpells={playerSpells}
        isWaitingForRoll={isWaitingForRoll}
        rightPanelContent={rightPanelContent}
        onClose={() => setLeftSidebarOpen(false)}
        onSelectPanel={handleSelectPanel}
        onToggleEquip={handleToggleEquip}
        storyMemory={readerMemory}
        recap={chapterRecap}
        sessionId={initialSession.id}
        milestones={milestoneStatuses}
        bondDeltas={bondDeltas}
        onAppearanceSaved={() => void loadGameData()}
        onUseItem={handleUseItem}
        onDropItem={handleDropItem}
        isHost={initialSession.owner_user_id === currentPlayer.user_id}
        currentTurnPlayerId={currentTurnPlayerId}
        onBookmarksChange={handleBookmarksChange}
        heroCard={heroCard}
        onSpeakCompanion={prefillCompanionPrompt}
        transcriptMessages={transcriptMessages}
        timelineMessages={timelineMessages}
        bookmarkedIds={bookmarkedIds}
        onJumpToMessage={jumpToTranscriptMessage}
        onPinnedFactsChange={handlePinnedFactsChange}
        onPlayerNotesChange={handlePlayerNotesChange}
        searchRequest={storySearchRequest}
        onOpenStorybook={() => setStorybookOpen(true)}
        journalTabRequest={journalTabRequest}
        journalTabNonce={journalTabNonce}
      />

      {/* ══════════════════════════════════════
          MAIN CONTENT AREA
         ══════════════════════════════════════ */}
      <BoardPlayLayout
        creatorEntry={
          !canvas ? (
            <BoardCreatorEntry
              onOpenCreator={() => {
                setMobileDrawerTab("character")
                setMobileDrawerOpen(true)
              }}
            />
          ) : null
        }
        className={cn((arriving || canvas) && play.first, "flex-1 flex flex-col min-w-0 min-h-0 max-w-full overflow-x-hidden")}
      >
        {/* ── Top bar ── */}
        <GameHeader
          sessionName={campaignCardDisplayTitle({
            name: initialSession.name || "",
            characterName: currentPlayer.character_name,
            scenarioLabel: placeLabel(readerMemory?.scene.where ?? currentPlayer.location ?? ""),
          })}
          currentPlayer={currentPlayer}
          hpPercent={hpPercent}
          leftSidebarOpen={leftSidebarOpen}
          mobileDrawerOpen={mobileDrawerOpen}
          isExiting={isExiting}
          onOpenSidebar={() => setLeftSidebarOpen(true)}
          onOpenMobileDrawer={() => {
            setMobileDrawerTab("character")
            setMobileDrawerOpen(true)
          }}
          onSaveAndExit={handleSaveAndExit}
          onMatureChange={(enabled) => {
            if (!isSending) return enabled ? setShowAgeVerification(true) : void persistMature(false)
          }}
          matureCraft={matureCraft}
          onCraftChange={(craft) => void persistCraft(craft)}
          onFadeToBlack={() => {
            void (async () => {
              const ok = await persistCraft({ ...matureCraft, fadeToBlack: true })
              if (ok) toast.message("Fading this scene to black.")
            })()
          }}
          sessionId={initialSession.id}
          turnsLabel={
            isGuest
              ? guestTurnMeterLabel({ isGuest: true, used: guestTurnsUsed, limit: GUEST_TURN_CAP })
              : quotaView
                ? guestTurnMeterLabel({
                    isGuest: false,
                    used: quotaView.used,
                    limit: quotaView.limit,
                    party: quotaView.payer === "host",
                  })
                : null
          }
          turnsExhausted={
            isGuest
              ? guestTurnsUsed >= GUEST_TURN_CAP
              : !!quotaView && quotaView.limit !== null && quotaView.used >= quotaView.limit
          }
          onTurnsPillClick={() => setUpgradeOpen(true)}
          onUpgrade={() => setUpgradeOpen(true)}
          onDifficultyChange={(mode) => {
            void setCampaignDifficulty(initialSession.id, mode)
          }}
          initialPacingNote={storyMemory?.pacingNote}
          onPacingNoteChange={(note) => {
            setStoryMemory((prev) => {
              if (!prev) return prev
              if (note) return { ...prev, pacingNote: note }
              const { pacingNote: _drop, ...rest } = prev
              return rest
            })
          }}
          initialDmLength={storyMemory?.dmLength}
          canEditDmLength={initialSession.owner_user_id === currentPlayer.user_id}
          onDmLengthChange={(dmLength: DmLength) => {
            setStoryMemory((prev) => (prev ? applyFreshDmLength(prev, dmLength) : prev))
          }}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenMap={() => {
            setLeftSidebarOpen(false)
            handleSelectPanel("map")
          }}
          onOpenQuests={openQuestJournal}
          placeName={placeLabel(
            exploreLocationId
              ? (locationById(exploreLocationId).stop ?? locationById(exploreLocationId).name)
              : (currentLocation ?? readerMemory?.scene.where ?? ""),
          )}
          gold={currentPlayer.gold}
          sceneView={canvas && exploreScene ? sceneView : null}
          onSceneView={(mode) => {
            setSceneView(mode)
            if (mode === "read") setReading(false)
          }}
          onOpenSatchel={() => {
            if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
              setMobileDrawerTab("inventory")
              setMobileDrawerOpen(true)
            } else {
              setLeftSidebarOpen(false)
              handleSelectPanel("inventory")
            }
          }}
          onOpenBonds={() => {
            if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
              setMobileDrawerTab("bonds")
              setMobileDrawerOpen(true)
            } else {
              setRightPanelContent(null)
              setLeftSidebarOpen(true)
              window.setTimeout(() => {
                const bonds = document.getElementById("play-bonds")
                const viewport = bonds?.closest("[data-slot='scroll-area']")?.querySelector<HTMLElement>("[data-slot='scroll-area-viewport']")
                if (!bonds || !viewport) return
                viewport.scrollTop += bonds.getBoundingClientRect().top - viewport.getBoundingClientRect().top
              }, 320)
            }
          }}
        />
        <QuickReferenceModal open={guideOpen} onOpenChange={setGuideOpen} />
        <StorybookReaderModal
          open={storybookOpen}
          onOpenChange={setStorybookOpen}
          title={campaignCardDisplayTitle({
            name: initialSession.name || "",
            characterName: currentPlayer.character_name,
            scenarioLabel: placeLabel(readerMemory?.scene.where ?? currentPlayer.location ?? ""),
          })}
          messages={timelineMessages}
          voyage={soloCourt ? storyMemory?.tideglass : undefined}
        />
        <AmbienceHost />

        <PlayAlertRail>
          {!isInitializing && missingScenes ? (
            <p
              role="status"
              className="flex shrink-0 items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm"
            >
              <AlertCircle aria-hidden className="size-4 shrink-0 text-primary" />
              Some interactive scenes couldn’t load. You can keep playing the story.
            </p>
          ) : null}
          {!isInitializing ? (
            <SaveStoryBanner
              sessionId={initialSession.id}
              visible={false}
            />
          ) : null}
          {!isInitializing ? (
            <ChapterRecapBanner
              sessionId={initialSession.id}
              recap={chapterRecap}
              visible={shouldShowChapterRecap({
                turnCount: chapterRecapTurnCount(events),
                dismissed: false,
              })}
            />
          ) : null}
        </PlayAlertRail>

        <div className="max-h-[min(45dvh,22rem)] overflow-y-auto overflow-x-hidden shrink min-h-0">
          <BossIntro
            title={bossIntro?.title ?? ""}
            subtitle={bossIntro?.subtitle}
            active={bossIntroActive && Boolean(bossIntro)}
            onDone={() => setBossIntroActive(false)}
          />

          {inCombat && enemies.length > 0 && (
            <CombatPanel enemies={enemies} isInCombat={inCombat} className="mx-3 mt-2 shrink-0" />
          )}
          {inCombat && enemies.length > 0 && (
            <div className="mx-3 mt-2 shrink-0">
              <CombatActionBar
                onAction={(action) => void handleSendAction(action)}
                disabled={isSending || isInitializing || isWaitingForRoll || muted}
              />
            </div>
          )}

          {levelUpReward && (
            <div className="mx-3 mt-2 mb-2 shrink-0">
              <LevelUpModal
                reward={levelUpReward}
                characterName={currentPlayer.character_name || "Hero"}
                characterClass={currentPlayer.character_class || "Adventurer"}
                onClose={() => setLevelUpReward(null)}
              />
            </div>
          )}
        </div>

        {/* ── Error Display ── */}
        {error && (
          <div className="mx-3 mt-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center gap-2 shrink-0">
            <AlertCircle className="size-4 text-destructive shrink-0" />
            <span className="text-xs text-destructive flex-1">{error}</span>
            <Button variant="ghost" size="icon" onClick={() => setError(null)} className="size-11 md:size-6 shrink-0" aria-label="Dismiss error">
              <X className="size-3" />
            </Button>
          </div>
        )}

        {canvas && worldViewport ? (
          <PlayWorldStage
            world={worldViewport}
            worldView={world2dView}
            chrome={
              <>
                {!reading || !hasOpeningNarration ? (
                  <PlayStoryRail
                    player={currentPlayer}
                    hero={heroCard}
                    quest={quickGlance.quest}
                  />
                ) : null}
                <PlayNarrationSheet
                  expanded={reading}
                  onExpandedChange={setReading}
                  previewLabel={narrationPeekLabel}
                >
                  {adventureLogCard}
                </PlayNarrationSheet>
              </>
            }
          />
        ) : (
          <>
            {(hasOpeningNarration || harbor) && !isInitializing && (
              <>
                {roomLocationId && readerMemory && (
                  <LocationScene
                    locationId={roomLocationId}
                    memory={readerMemory as unknown as Record<string, unknown>}
                    inventory={inventory.filter((item) => item.player_id === currentPlayer.id)}
                    bondStages={bondStages}
                    disabled={locationChipDisabled}
                    onChoose={(label) => void handleSendAction(label)}
                  />
                )}
                <BoardLivingScene
                  travel={initialSession.max_players === 1 ? travelFromMap : undefined}
                  inventory={inventory.filter((item) => item.player_id === currentPlayer.id)}
                  blocked={mapBlocked}
                  blockedMessage={travelBlockedCopy}
                  location={scene.location}
                  timeOfDay={
                    storyMemory
                      ? readWorldClock(storyMemory as unknown as Record<string, unknown>).time
                      : undefined
                  }
                  place={scene.place}
                  hero={currentPlayer.character_name || "Hero"}
                  look={character?.harborLook}
                  ancestry={character?.appearance?.lineage}
                  beat={scene.beat}
                  companion={sceneCompanion}
                  together={scene.together}
                  item={prize}
                  battle={
                    scene.enemy && {
                      enemy: scene.enemy.name,
                      hp: scene.enemy.current_hp,
                      maxHp: scene.enemy.max_hp,
                      boss: scene.boss,
                      event: currentPlayer.hit_points <= 0 ? "defeat" : scene.event,
                    }
                  }
                  onBossStance={(stance) => void handleSendAction(`Take a ${stance} stance`)}
                />
              </>
            )}
            <div id="adventure-log" className="flex-1 min-h-0 min-w-0">
              {adventureLogCard}
            </div>
          </>
        )}

        <PlayTurnAffordance
          isMultiplayer={isMultiplayer && !!turnPlayer}
          isMyTurn={isMyTurn}
          turnPlayerName={turnPlayer?.character_name}
          turnBusy={turnBusy}
          streaming={!!streamingNarration}
          muted={muted}
        />
        {check ? (
          <PlayRollStrip
            className="mx-3 mt-2 shrink-0"
            label={
              check.saved
                ? `Saved · ${check.saved.data.total}`
                : `${check.request.dice}${
                    check.request.modifier
                      ? (check.request.modifier > 0 ? "+" : "") + check.request.modifier
                      : ""
                  }${check.request.dc != null ? ` vs DC ${check.request.dc}` : ""}`
            }
            purpose={check.request.purpose}
            actionLabel={isSending ? "Resolving…" : check.saved ? "Continue story" : "Roll & continue"}
            disabled={
              isSending || !isMyTurn || !!(check.saved && check.saved.player !== currentPlayer.id)
            }
            onAction={() => void continueCheck()}
          />
        ) : null}

        {!canvas && rewindControl}

        {/* ── Action Input ── */}
        <div
          className={cn(
            play.composer,
            play.composerWithDock,
            "game-composer story-composer-bar max-h-[62dvh] overflow-y-auto z-20 px-3 md:pt-2 shrink md:shrink-0 pb-[max(0.25rem,env(safe-area-inset-bottom,0px))] md:pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] safe-area-inset-x",
          )}
        >
          <div className="max-w-3xl mx-auto w-full min-w-0 space-y-1 md:space-y-2">
            {shouldOpenStoryOnTurnOne(countPlayerActions(events)) ? (
              <p className={cn(play.composerHint, "text-sm text-muted-foreground")} role="status">
                Type what you do, or tap a suggestion.
              </p>
            ) : null}
            {recovering && (
              <p role="status" className="text-sm text-primary">
                Waiting for the saved reply. Your words are safe. We’ll check without sending again.
              </p>
            )}
            {(isOffline || failedAction) && (
              <div className="min-w-0 rounded-lg border border-border bg-card/90 px-3 py-2" role="status">
                <p className="text-sm break-words text-foreground">
                  {isOffline
                    ? "You're offline. This device still has your words."
                    : failedAction?.refresh === "failed"
                      ? "Couldn’t refresh. Keep this draft and check again when connected."
                      : failedAction?.refresh === "checked"
                        ? "Story refreshed. Look for a reply before sending again."
                        : failedAction?.uncertain
                          ? "Turn unconfirmed. Check the story for a reply before sending again."
                          : "The narrator stopped. Your action is ready to retry."}
                </p>
                {failedAction && (
                  <div className="flex flex-wrap items-center gap-x-3">
                    {failedAction.uncertain ? (
                      <button
                        type="button"
                        className="min-h-11 text-primary underline"
                        disabled={isSending || isOffline || failedAction.refresh === "checking"}
                        onClick={async () => {
                          const checking = { ...failedAction, refresh: "checking" as const }
                          setFailedAction(checking)
                          const checked = devThreadFixture || await loadGameData()
                          setFailedAction((current) => current === checking
                            ? { ...current, refresh: checked ? "checked" : "failed" }
                            : current)
                        }}
                      >
                        {failedAction.refresh === "checking" ? "Checking…" : "Refresh story"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="min-h-11 text-primary underline"
                        disabled={isSending || isOffline}
                        onClick={() => void handleSendAction(failedAction.text)}
                      >
                        Retry action
                      </button>
                    )}
                    <button
                      type="button"
                      className="min-h-11 underline"
                      disabled={isSending}
                      onClick={() => {
                        setPlayerAction(failedAction.text)
                        playerActionRef.current = failedAction.text
                        setFailedAction(null)
                        inputRef.current?.focus()
                      }}
                    >
                      Edit draft
                    </button>
                  </div>
                )}
              </div>
            )}
            {rollBannerModel && !check?.saved ? (
              <D20RollBanner model={rollBannerModel} onDismiss={dismissRollBanner} />
            ) : null}
            <ApproachPills
              value={approach}
              onChange={(next) => {
                setApproach(next)
                inputRef.current?.focus()
              }}
              disabled={isSending || isInitializing || muted}
            />
            <QuickGlanceStrip
              model={quickGlance}
              disabled={isSending || isInitializing || muted || isWaitingForRoll}
              onPrefill={prefillCompanionPrompt}
            />
            {(!journey || journey === currentLocation) && actionButtons}
            <div className={play.tray}>
              {arriving && !canvas && (
                <label htmlFor="hero-move" className={play.invitation}>
                  What do you do?
                </label>
              )}
              <button
                type="button"
                className="min-h-11 inline-flex items-center gap-1 text-sm text-primary"
                aria-expanded={toolsOpen}
                aria-controls="move-options"
                onClick={() => setToolsOpen(!toolsOpen)}
              >
                <ChevronDown aria-hidden className={cn("size-4 shrink-0", toolsOpen && "rotate-180")} />
                {toolsOpen ? "Hide options" : arriving || canvas ? (nsfwMode ? "Mature · Options" : "PG-13 · Options") : "Approach & kit"}{approach ? ` · ${approach}` : ""}
              </button>
              {!arriving && !canvas && extraActions}
            </div>
            <div id="move-options" hidden={!toolsOpen} className={play.options}>
              {(hasOpeningNarration || harbor) && !isGuest && initialSession.max_players === 1 && (
                <NarratorMode sessionId={initialSession.id} mature={nsfwMode} disabled={isSending || isInitializing}
                  onChange={setNsfwMode} onBusy={setModeBusy} />
              )}
              <div className="flex flex-wrap items-center gap-x-4 text-sm">
                {(arriving || canvas) && extraActions}
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-2"
                  onClick={() => handleSelectPanel("map")}
                >
                  <Map aria-hidden className="size-4" /> {canvas ? "Travel log & places" : "World map"}
                </button>
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-2"
                  onClick={() => {
                    if (window.innerWidth >= 768) {
                      handleSelectPanel("inventory")
                    } else {
                      setMobileDrawerTab("inventory")
                      setMobileDrawerOpen(true)
                    }
                  }}
                >
                  <Package aria-hidden className="size-4" /> Inventory
                </button>
                <span className="ml-auto hidden md:inline-flex text-xs text-muted-foreground">
                  Ctrl K / ⌘K Search
                </span>
              </div>
              {canvas && rewindControl}
            </div>
          </div>
          {journey && journey !== currentLocation && !isInitializing ? (
            <div className="flex items-center gap-2 max-w-3xl mx-auto">
              <button type="button" className="min-h-11 grow rounded-lg border border-primary text-primary"
                disabled={courtBlocked || !!playerAction} onClick={() => {
                  draftCourt("I travel to " + journey)
                  setJourney(undefined)
                }}>
                {unsentDraftBlocksTravel ? "Finish your draft before travel" : "Plan travel to " + journey}
              </button>
              <button type="button" className="min-h-11 px-3" onClick={() => setJourney(undefined)}>Stay</button>
            </div>
          ) : null}
          <div className={cn(play.write, "flex gap-2.5 max-w-3xl mx-auto w-full min-w-0 mt-2")}>
            <RoleplayInput
              id="hero-move"
              ref={inputRef}
              placeholder={
                muted
                  ? "The host has muted you"
                  : isWaitingForRoll
                    ? check?.saved ? "Continue your saved check…" : "Roll dice first…"
                    : canvas ? "Speak, travel or act…" : openingPage ? `“${openingPage.prompt}”` : "Type what you do…"
              }
              value={playerAction}
              onChange={(e) => {
                if (!isSending) markTurn(initialSession.id)
                setFailedAction(null)
                setPlayerAction(e.target.value)
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return
                const shortcut = matchGameShortcut({
                  key: e.key,
                  metaKey: e.metaKey,
                  ctrlKey: e.ctrlKey,
                  altKey: e.altKey,
                  shiftKey: e.shiftKey,
                  isComposing: e.nativeEvent.isComposing,
                  repeat: e.repeat,
                  composerFocused: true,
                  submitInFlight: isSending || sendInFlightRef.current,
                })
                if (shortcut?.id === "submit") {
                  e.preventDefault()
                  void handleSendAction()
                  return
                }
                if (e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
                  e.preventDefault()
                  void handleSendAction()
                }
              }}
              disabled={isSending || isInitializing || isWaitingForRoll || muted}
              className="flex-1 min-h-12 text-base bg-input border-primary/80 rounded-md touch-manipulation placeholder:text-foreground/80"
              inputMode="text"
              enterKeyHint="send"
              aria-label={arriving ? "What do you do? Write your own words or action" : "Player action"}
            />
            <Button
              onClick={() => handleSendAction()}
              disabled={isSending || isInitializing || isWaitingForRoll || muted || !playerAction.trim()}
              size="icon"
              className="touch-target shrink-0 min-h-12 min-w-12 size-12 rounded-md bg-primary text-primary-foreground border-0"
              aria-label="Send action"
            >
              {isSending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
            </Button>
          </div>
        </div>

        <PlayBottomDock
          activeDrawerTab={mobileDrawerOpen ? mobileDrawerTab : null}
          drawerOpen={mobileDrawerOpen}
          mapSheetOpen={
            !!rightPanelContent &&
            (rightPanelContent === "map" || rightPanelContent === "dice")
          }
          isWaitingForRoll={isWaitingForRoll}
          disabled={isInitializing}
          onAction={handlePlayDock}
        />
      </BoardPlayLayout>

      {/* ══════════════════════════════════════
          DESKTOP RIGHT PANEL
         ══════════════════════════════════════ */}
      {rightPanelContent && (
        <aside className="hidden md:flex w-80 lg:w-96 border-l border-border bg-card/80 backdrop-blur-sm flex-col animate-in slide-in-from-right duration-200 shrink-0">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              {rightPanelContent === "dice" && <Dice6 className="size-4 text-chart-3" />}
              {rightPanelContent === "map" && <Map className="size-4 text-chart-5" />}
              {rightPanelContent === "spellbook" && <BookOpen className="size-4 text-chart-3" />}
              {rightPanelContent === "inventory" && <Package className="size-4 text-accent" />}
              <span className="font-semibold text-sm font-display tracking-wide">
                {rightPanelContent === "dice" && "Dice Roller"}
                {rightPanelContent === "map" && "World Map"}
                {rightPanelContent === "spellbook" && "Spellbook"}
                {rightPanelContent === "inventory" && "Inventory"}
              </span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRightPanelContent(null)}
              className="size-7"
              aria-label="Close panel"
            >
              <X className="size-4" />
            </Button>
          </div>

          <BoardToolPanels
            content={rightPanelContent}
            sessionId={initialSession.id}
            currentPlayer={currentPlayer}
            inventory={inventory}
            playerSpells={playerSpells}
            currentLocation={currentLocation}
            pendingDiceRoll={pendingDiceRoll}
            onRoll={handleDiceRoll}
            onAutoRoll={executePendingRoll}
            onPendingRollFinished={dismissPendingRollPanel}
            onTravel={prefillComposer}
            onCastSpell={handleCastSpell}
            onToggleEquip={handleToggleEquip}
            onClose={() => setRightPanelContent(null)}
            discoveredLocations={discoveredLocations}
            onPrefillTravel={prefillComposer}
            travelDisabled={mapBlocked}
            travelBlockedMessage={travelBlockedCopy}
            diceMessages={events}
            storyMemory={readerMemory as unknown as Record<string, unknown> | null}
            roomLocationId={roomLocationId}
            bondStages={bondStages}
            locationChipDisabled={locationChipDisabled}
            onStoryItemUse={handleStoryItemUse}
            onStoryItemGift={handleStoryItemGift}
            exploreRegionMap={
              canvas && exploreScene && roomLocationId
                ? {
                    currentLocationId: roomLocationId,
                    onTravelHere: (id) => void submitExploreMapTravel(id, "walk"),
                    onFastTravel: (id) => void submitExploreMapTravel(id, "fast"),
                  }
                : undefined
            }
          />
        </aside>
      )}

      {/* ══════════════════════════════════════
          MOBILE BOTTOM DRAWER (character/tools)
         ══════════════════════════════════════ */}
      <Drawer open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <DrawerContent
          className="safe-area-body flex h-[75dvh] flex-col pb-[env(safe-area-inset-bottom,0px)] motion-reduce:animate-none! motion-reduce:transition-none!"
          onCloseAutoFocus={(event) => {
            if (returnFocusToComposer.current) {
              event.preventDefault()
              returnFocusToComposer.current = false
              inputRef.current?.focus()
              return
            }
            const pending = transcriptJumpRef.current
            if (!pending) return
            event.preventDefault()
            scrollTranscriptMessage(pending.id)
          }}
        >
          <DrawerTitle className="sr-only">Character & Tools</DrawerTitle>
          <DrawerDescription className="sr-only">
            Open Story for your journal, Items for keepsakes, or Bonds for companions.
          </DrawerDescription>
          <div className="flex items-center justify-between gap-2 px-3 pt-2 shrink-0">
            <button
              type="button"
              className="min-h-11 px-2 text-sm font-medium text-primary"
              onClick={() => setMobileDrawerOpen(false)}
            >
              Back to play
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11 size-11"
              aria-label="Close menu"
              onClick={() => setMobileDrawerOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>
          <MobileDrawerContent
            mobileDrawerTab={mobileDrawerTab}
            storyMemory={readerMemory}
            recap={chapterRecap}
            setMobileDrawerTab={setMobileDrawerTab}
            currentPlayer={currentPlayer}
            inventory={inventory}
            allPlayers={allPlayers}
            playerSpells={playerSpells}
            isWaitingForRoll={isWaitingForRoll}
            setRightPanelContent={setRightPanelContent}
            setMobileDrawerOpen={setMobileDrawerOpen}
            effectiveAC={effectiveAC}
            sessionId={initialSession.id}
            milestones={milestoneStatuses}
            bondDeltas={bondDeltas}
            onAppearanceSaved={() => void loadGameData()}
            onToggleEquip={handleToggleEquip}
            onUseItem={handleUseItem}
            onDropItem={handleDropItem}
            isHost={initialSession.owner_user_id === currentPlayer.user_id}
            currentTurnPlayerId={currentTurnPlayerId}
            onBookmarksChange={handleBookmarksChange}
            heroCard={heroCard}
            onSpeakCompanion={prefillCompanionPrompt}
            onComposeAction={prefillCompanionPrompt}
            transcriptMessages={transcriptMessages}
            timelineMessages={timelineMessages}
            bookmarkedIds={bookmarkedIds}
            onJumpToMessage={jumpToTranscriptMessage}
            onPinnedFactsChange={handlePinnedFactsChange}
            onPlayerNotesChange={handlePlayerNotesChange}
            searchRequest={storySearchRequest}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenStorybook={() => setStorybookOpen(true)}
            journalTabRequest={journalTabRequest}
            journalTabNonce={journalTabNonce}
          />
        </DrawerContent>
      </Drawer>

      {/* ══════════════════════════════════════
          MOBILE TOOL SHEET (dice/map/spells)
         ══════════════════════════════════════ */}
      <Sheet
        open={!!rightPanelContent && typeof window !== "undefined" && window.innerWidth < 768}
        onOpenChange={(open) => { if (!open) setRightPanelContent(null) }}
      >
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="safe-area-body h-[80dvh] gap-0 pb-[env(safe-area-inset-bottom,0px)] data-[state=open]:duration-200 data-[state=closed]:duration-200 motion-reduce:animate-none!"
          onCloseAutoFocus={(event) => {
            if (!focusComposerAfterPanelClose.current) return
            focusComposerAfterPanelClose.current = false
            event.preventDefault()
            inputRef.current?.focus()
          }}
        >
          <SheetTitle className="sr-only">
            {rightPanelContent === "dice" ? "Dice Roller" : rightPanelContent === "map" ? "World Map" : "Spellbook"}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {rightPanelContent === "dice"
              ? "Review the requested check or choose a die to roll."
              : rightPanelContent === "map"
                ? "Review discovered places and choose a destination."
                : "Review your spells and choose one to cast."}
          </SheetDescription>
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              {rightPanelContent === "dice" && <Dice6 className="size-4 text-chart-3" />}
              {rightPanelContent === "map" && <Map className="size-4 text-chart-5" />}
              {rightPanelContent === "spellbook" && <BookOpen className="size-4 text-chart-3" />}
              <span className="font-semibold text-sm font-display">
                {rightPanelContent === "dice" && "Dice Roller"}
                {rightPanelContent === "map" && "World Map"}
                {rightPanelContent === "spellbook" && "Spellbook"}
              </span>
            </div>
            <Button variant="ghost" onClick={() => setRightPanelContent(null)} className="min-h-11 min-w-11 gap-1 px-2" aria-label="Close panel">
              <span className="text-sm">Back to play</span>
              <X className="size-4" />
            </Button>
          </div>
          <div className="flex-1 overflow-auto">
            {rightPanelContent && (
              <BoardToolPanels
                content={rightPanelContent}
                sessionId={initialSession.id}
                currentPlayer={currentPlayer}
                inventory={inventory}
                playerSpells={playerSpells}
                currentLocation={currentLocation}
                pendingDiceRoll={pendingDiceRoll}
                onRoll={handleDiceRoll}
                onAutoRoll={executePendingRoll}
                onPendingRollFinished={dismissPendingRollPanel}
                onTravel={prefillComposer}
                onCastSpell={handleCastSpell}
                onToggleEquip={handleToggleEquip}
                onClose={() => setRightPanelContent(null)}
                discoveredLocations={discoveredLocations}
                onPrefillTravel={prefillComposer}
                travelDisabled={mapBlocked}
                travelBlockedMessage={travelBlockedCopy}
                diceMessages={events}
                storyMemory={readerMemory as unknown as Record<string, unknown> | null}
                roomLocationId={roomLocationId}
                bondStages={bondStages}
                locationChipDisabled={locationChipDisabled}
                onStoryItemUse={handleStoryItemUse}
                onStoryItemGift={handleStoryItemGift}
                exploreRegionMap={
                  canvas && exploreScene && roomLocationId
                    ? {
                        currentLocationId: roomLocationId,
                        onTravelHere: (id) => void submitExploreMapTravel(id, "walk"),
                        onFastTravel: (id) => void submitExploreMapTravel(id, "fast"),
                      }
                    : undefined
                }
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      {billingOffers && quotaView && (
        <TurnUpgradeSheet
          open={upgradeOpen}
          onOpenChange={setUpgradeOpen}
          returnUrl={typeof window !== "undefined" ? window.location.href : `/game/${initialSession.id}`}
          plans={billingOffers.plans}
          pack={billingOffers.pack}
          baselineTier={quotaView.tier}
          baselineCredits={quotaView.credits}
          remaining={remainingTurns}
          window={quotaView.window}
          onFulfillment={() => {
            void refreshQuota()
            const pending = pendingTurnRef.current
            if (pending && (!pending.mapClick || !playerActionRef.current)) {
              void streamTurn(pending.body, pending.restore, { mapClick: pending.mapClick })
            }
          }}
          usPurchasesAllowed={usPurchasesAllowed}
        />
      )}
    </div>
    </CourtProgress>
  )
}

// ─── Helper Functions ────────────────────────────────────────────────────────

function parseBossIntroFromMessage(message: string): { title: string; subtitle?: string } | null {
  const lower = message.toLowerCase()
  const bossCue =
    /\b(boss|champion|colossus|ancient|horror|warlord|lich|dragon|titan)\b/.test(lower) &&
    /\b(emerges|appears|rises|blocks your path|stands before|roars|unleashes|materializes)\b/.test(lower)
  if (!bossCue) return null
  const bold = message.match(/\*\*([^*]+)\*\*/)
  const title = bold?.[1]?.trim() || "A terrible foe"
  return {
    title,
    subtitle: lower.includes("initiative") ? "Combat begins." : "The air turns cold.",
  }
}

function generateLevelUpReward(level: number, characterClass: string): LevelUpReward {
  const reward: LevelUpReward = {
    level,
    hp_gain: Math.floor(Math.random() * 10) + 1,
    new_abilities: [],
    new_spells: [],
    stat_increases: {},
    features: [],
  }

  if ([4, 8, 12, 16, 19].includes(level)) {
    reward.features.push("Ability Score Improvement: Choose two ability scores to increase by 1, or one by 2.")
  }

  switch (characterClass) {
    case "Fighter":
      if (level === 2) reward.new_abilities.push("Action Surge: Take an additional action once per rest")
      if (level === 3) reward.features.push("Choose your Martial Archetype")
      if (level === 5) reward.new_abilities.push("Extra Attack")
      break
    case "Wizard":
      if (level === 2) reward.features.push("Choose your Arcane Tradition")
      if (level === 3) reward.new_spells.push("2 new 2nd-level spells")
      if (level === 5) reward.new_spells.push("2 new 3rd-level spells")
      break
    case "Rogue":
      if (level === 2) reward.new_abilities.push("Cunning Action")
      if (level === 3) reward.features.push("Choose your Roguish Archetype")
      if (level === 5) reward.new_abilities.push("Uncanny Dodge")
      break
    case "Cleric":
      if (level === 2) reward.features.push("Channel Divinity: Turn Undead")
      if (level === 5) reward.new_abilities.push("Destroy Undead")
      break
    case "Barbarian":
      if (level === 2) reward.new_abilities.push("Reckless Attack + Danger Sense")
      if (level === 3) reward.features.push("Choose your Primal Path")
      if (level === 5) reward.new_abilities.push("Extra Attack + Fast Movement")
      break
    case "Ranger":
      if (level === 2) reward.new_abilities.push("Fighting Style + Spellcasting")
      if (level === 3) reward.features.push("Choose your Ranger Archetype")
      if (level === 5) reward.new_abilities.push("Extra Attack")
      break
    case "Paladin":
      if (level === 2) reward.new_abilities.push("Divine Smite + Fighting Style")
      if (level === 3) reward.features.push("Divine Health + Sacred Oath")
      if (level === 5) reward.new_abilities.push("Extra Attack")
      break
    case "Bard":
      if (level === 2) reward.new_abilities.push("Jack of All Trades + Song of Rest")
      if (level === 3) reward.features.push("Choose your Bard College + Expertise")
      if (level === 5) reward.new_abilities.push("Font of Inspiration")
      break
  }

  return reward
}
