"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import Link from "next/link"
import type { GameSession, Player, GameEvent, Enemy, LevelUpReward } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import {
  Sparkles,
  Send,
  AlertCircle,
  Loader2,
  Map,
  BookOpen,
  Dice6,
  Package,
  X,
} from "lucide-react"
import { getGameEvents, initializeGameStory } from "@/app/actions/game-engine-actions"
import { parseRollRequest } from "@/lib/game/roll-request"
import { useGameEvents } from "@/hooks/useGameEvents"
import { useGameData } from "@/hooks/useGameData"
import {
  pauseGameSession,
  resumeGameSession,
  setSessionContentMode,
} from "@/app/actions/game-actions"
import { setItemEquipped } from "@/app/actions/inventory-actions"
import { LevelUpModal } from "@/components/level-up-modal"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

// HUD Components
import { CombatPanel, QuickActions, NarrationPanel } from "@/components/hud"
import { GameSettingsPanel } from "@/components/hud/settings-panel"
import { useGameSettingsSafe } from "@/contexts/game-settings"
import { contentModeErrorMessage } from "@/lib/ai/content-mode"
import { readDmStream } from "@/lib/ai/read-dm-stream"
import { countNarrations } from "@/lib/ai/visible-stream"
import { toast } from "sonner"
import { getMyQuota } from "@/app/actions/billing-actions"

// Game board sub-components (presentational; this container owns all state)
import {
  GameHeader,
  GameSidebar,
  MobileDrawerContent,
  ToolPanelBody,
  AgeVerificationModal,
} from "@/components/game"

type RightPanel = "dice" | "map" | "spellbook" | "inventory"

interface GameBoardProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function GameBoard({
  session: initialSession,
  currentPlayer: initialPlayer,
  allPlayers: _initialPlayers,
}: GameBoardProps) {
  const gameSettings = useGameSettingsSafe()

  // Server-synced game data (player, party members, event log, inventory)
  // extracted into a hook for testability and to keep this container smaller.
  const {
    currentPlayer,
    allPlayers,
    events,
    inventory,
    currentLocation,
    setCurrentLocation,
    loadGameData,
    loadGameDataRef,
  } = useGameData(initialSession.id, initialPlayer)

  // Local / transient UI state (input, panels, transient roll/combat UI, etc.)
  const [playerAction, setPlayerAction] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [quotaPaywall, setQuotaPaywall] = useState<null | "day" | "month">(null)
  const [isInitializing, setIsInitializing] = useState(true)
  // Multiplayer turn (from SSE sync); null = unclaimed / solo.
  const [currentTurnPlayerId, setCurrentTurnPlayerId] = useState<string | null>(
    initialSession.current_turn_player_id ?? null,
  )
  // Optimistic echo of the player's own action while the DM responds.
  const [optimisticAction, setOptimisticAction] = useState<string | null>(null)
  const [streamingNarration, setStreamingNarration] = useState<string | null>(null)
  const narrationBaseline = useRef<number | null>(null)

  // Desktop sidebar state
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  const [rightPanelContent, setRightPanelContent] = useState<RightPanel | null>(null)

  // Mobile drawer state
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [mobileDrawerTab, setMobileDrawerTab] = useState<
    "character" | "inventory" | "party" | "tools"
  >("character")

  // Game / interaction state
  const [inCombat, setInCombat] = useState(false)
  // Sync nsfwMode with game settings context
  const nsfwMode = gameSettings.matureMode
  const setNsfwMode = gameSettings.setMatureMode
  const [pendingDiceRoll, setPendingDiceRoll] = useState<{
    dice: string
    modifier: number
    purpose: string
    dc?: number
  } | null>(null)
  const [isWaitingForRoll, setIsWaitingForRoll] = useState(false)
  const [enemies, setEnemies] = useState<Enemy[]>([])
  const [levelUpReward, setLevelUpReward] = useState<LevelUpReward | null>(null)
  const [showAgeVerification, setShowAgeVerification] = useState(false)
  const [isExiting, setIsExiting] = useState(false)

  // Refs for scroll, init guard, and input focus.
  const scrollRef = useRef<HTMLDivElement>(null)
  const initAttempted = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Keep the SSE callback pointed at the latest loadGameData closure.
  // loadGameDataRef is a stable ref object; including it is safe and silences the exhaustive-deps rule.
  useEffect(() => {
    loadGameDataRef.current = loadGameData
  }, [loadGameData, loadGameDataRef])

  // Save & exit: pause solo sessions (multiplayer keeps running) then return to lobby.
  const handleSaveAndExit = async () => {
    setIsExiting(true)
    try {
      await pauseGameSession(initialSession.id)
    } catch {
      // Progress is already persisted server-side; never block the exit.
    }
    window.location.href = "/"
  }

  // Auto-resume a paused session when a member opens it again.
  useEffect(() => {
    if (initialSession.status === "paused") {
      resumeGameSession(initialSession.id).catch(() => {})
    }
  }, [initialSession.id, initialSession.status])

  // Initialize game
  useEffect(() => {
    const initGame = async () => {
      if (initAttempted.current) return
      initAttempted.current = true
      setIsInitializing(true)
      try {
        const existingEvents = await getGameEvents(initialSession.id)
        if (existingEvents.length === 0) {
          await initializeGameStory(initialSession.id)
        }
        await loadGameData()
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to start adventure")
      } finally {
        setIsInitializing(false)
      }
    }
    initGame()
  }, [initialSession.id, loadGameData])

  // Real-time updates via SSE (replaces the old 5s poll). The stream pushes
  // new game events and change-only sync frames; each triggers a data refresh
  // through the ref so we don't re-establish the connection on every render.
  const { isConnected: sseConnected } = useGameEvents({
    sessionId: initialSession.id,
    playerToken: currentPlayer?.id || "",
    enabled: !isInitializing && !!currentPlayer?.id,
    onEvent: () => loadGameDataRef.current(),
    onSync: (sync) => {
      setCurrentTurnPlayerId(
        (sync as { currentTurnPlayerId?: string | null }).currentTurnPlayerId ?? null,
      )
      loadGameDataRef.current()
    },
  })

  // Safety net: SSE can silently stall behind some proxies. Poll slowly while
  // connected (30s) as a backstop, faster (5s) when the stream is down.
  // loadGameDataRef is a stable ref object; including it is safe and silences the exhaustive-deps rule.
  useEffect(() => {
    if (isInitializing) return
    const interval = setInterval(() => loadGameDataRef.current(), sseConnected ? 30000 : 5000)
    return () => clearInterval(interval)
  }, [isInitializing, sseConnected, loadGameDataRef])

  // Auto-scroll on new events
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [events, streamingNarration])

  // Combat detection. Depends only on `events` by design — it inspects the feed
  // and never needs to re-run when unrelated state changes.
  useEffect(() => {
    const recentEvents = events.slice(-5)
    const hasCombat = recentEvents.some(
      (e) =>
        e.event_type === "combat" ||
        e.message.toLowerCase().includes("attack") ||
        e.message.toLowerCase().includes("combat") ||
        e.message.toLowerCase().includes("initiative"),
    )
    setInCombat(hasCombat)
    if (hasCombat) {
      const lastNarration = [...events].reverse().find((e) => e.event_type === "narration")
      if (lastNarration) {
        const extractedEnemies = extractEnemiesFromMessage(lastNarration.message)
        if (extractedEnemies.length > 0) setEnemies(extractedEnemies)
      }
    } else {
      setEnemies([])
    }
  }, [events])

  // Level up detection
  useEffect(() => {
    const lastSystem = [...events].reverse().find((e) => e.event_type === "system")
    if (lastSystem && lastSystem.message.includes("reached Level")) {
      const levelMatch = lastSystem.message.match(/Level (\d+)/)
      if (levelMatch) {
        const newLevel = Number.parseInt(levelMatch[1])
        setLevelUpReward(
          generateLevelUpReward(newLevel, currentPlayer.character_class || "Fighter"),
        )
      }
    }
  }, [events, currentPlayer.character_class])

  // Dice roll detection. Reads `isWaitingForRoll` to decide whether to clear a
  // stale pending roll; intentionally keyed on `events` only so it runs once per
  // feed change (re-running on isWaitingForRoll would fight its own updates).
  useEffect(() => {
    const lastNarration = [...events].reverse().find((e) => e.event_type === "narration")
    if (!lastNarration) return
    const rollReq = parseRollRequest(lastNarration.message)
    if (rollReq) {
      const { dice, modifier, purpose, dc } = rollReq
      const rollResultExists = events.some(
        (e) =>
          e.event_type === "dice_roll" &&
          e.message.includes(purpose) &&
          e.created_at > lastNarration.created_at,
      )
      if (!rollResultExists) {
        setPendingDiceRoll({ dice, modifier, purpose, dc })
        setIsWaitingForRoll(true)
        setRightPanelContent("dice")
      } else {
        setPendingDiceRoll(null)
        setIsWaitingForRoll(false)
      }
    } else if (isWaitingForRoll) {
      setPendingDiceRoll(null)
      setIsWaitingForRoll(false)
    }
    // `isWaitingForRoll` is read but deliberately excluded: this effect is the
    // sole writer of that flag and must only react to new feed events.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events])

  /**
   * The narration row is saved before the HTTP call returns. A follow-up
   * summary model used to hold that call open, so the tale was on screen
   * while the input stayed locked. When the new narration is in the feed,
   * drop the weaving indicator immediately.
   */
  useEffect(() => {
    if (!isSending || narrationBaseline.current == null) return
    if (countNarrations(events) > narrationBaseline.current) {
      narrationBaseline.current = null
      setIsSending(false)
      setStreamingNarration(null)
      setOptimisticAction(null)
    }
  }, [events, isSending])

  const applyTurnError = (err: unknown, restore?: string) => {
    if (restore) setPlayerAction(restore)
    const message = err instanceof Error ? err.message : ""
    if (message === "CHARACTER_DEATH") {
      setError("Your character has died. Returning to lobby...")
      setTimeout(() => {
        window.location.href = "/"
      }, 3000)
      return
    }
    if (message === "AI_QUOTA_EXCEEDED") {
      setError(null)
      setQuotaPaywall("day")
      void getMyQuota()
        .then((quota) => setQuotaPaywall(quota.window === "month" ? "month" : "day"))
        .catch(() => setQuotaPaywall("day"))
    } else if (message === "NOT_YOUR_TURN") {
      setError("It's not your turn yet — wait for your party member to finish their action.")
    } else if (message === "RATE_LIMITED") {
      setError("Slow down, adventurer — too many actions in the last minute.")
    } else if (message === "DM_UNAVAILABLE") {
      setError("The Dungeon Master is catching their breath — tap Send to try again.")
    } else if (message === "AI_NOT_CONFIGURED") {
      setError(contentModeErrorMessage("AI_NOT_CONFIGURED") ?? "AI narration isn't configured.")
    } else if (message === "NO_PENDING_ROLL") {
      setError("There's no roll waiting.")
    } else {
      setError(restore ? "Something went wrong. Tap Send to try again." : "Failed to process roll")
    }
  }

  const streamTurn = useCallback(
    async (body: { action?: string; roll?: boolean }, restore?: string) => {
      narrationBaseline.current = countNarrations(events)
      setIsSending(true)
      setError(null)
      setQuotaPaywall(null)
      setStreamingNarration("")
      try {
        const response = await fetch("/api/dm/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: initialSession.id, ...body }),
        })
        await readDmStream(
          response,
          (text) => setStreamingNarration(text),
          () => {
            setIsSending(false)
            narrationBaseline.current = null
          },
        )
        setOptimisticAction(null)
        await loadGameData()
        setStreamingNarration(null)
      } catch (err) {
        setOptimisticAction(null)
        setStreamingNarration(null)
        applyTurnError(err, restore)
      } finally {
        setIsSending(false)
      }
    },
    [events, initialSession.id, loadGameData],
  )

  const handleDiceRoll = useCallback(
    async (_result?: { expression: string; dice: { value: number }[]; total: number }) => {
      if (!pendingDiceRoll || isSending) return
      setPendingDiceRoll(null)
      setIsWaitingForRoll(false)
      await streamTurn({ roll: true })
    },
    [pendingDiceRoll, isSending, streamTurn],
  )

  const autoRollAndContinue = handleDiceRoll

  const handleSendAction = useCallback(
    async (actionText?: string) => {
      if (isWaitingForRoll) {
        setError(
          'Complete the dice roll first — or tap "🎲 Auto-Roll & Continue" in the dice panel.',
        )
        setRightPanelContent("dice")
        return
      }
      const action = (actionText || playerAction).trim()
      if (!action || isSending) return
      setPlayerAction("")
      setOptimisticAction(action)
      await streamTurn({ action }, action)
    },
    [isWaitingForRoll, playerAction, isSending, streamTurn],
  )

  const handleCastSpell = (spell: string) => {
    handleSendAction(`I cast ${spell}!`)
    setRightPanelContent(null)
  }

  const handleToggleEquip = useCallback(
    async (itemId: string, equipped: boolean) => {
      try {
        await setItemEquipped(initialSession.id, itemId, equipped)
        await loadGameData()
      } catch {
        setError("Failed to update item equip state")
      }
    },
    [initialSession.id, loadGameData],
  )

  const handleTravel = (locationName: string) => {
    setCurrentLocation(locationName)
    handleSendAction(`I travel to ${locationName}`)
    setRightPanelContent(null)
  }

  // The campaign row is the source of truth. localStorage alone used to light
  // the switch while the model stayed in standard mode.
  useEffect(() => {
    setNsfwMode(initialSession.content_mode === "mature")
  }, [initialSession.content_mode, setNsfwMode])

  const persistMature = useCallback(
    async (enabled: boolean) => {
      const result = await setSessionContentMode(initialSession.id, enabled)
      if (!result.ok) {
        toast.error(contentModeErrorMessage(result.code) ?? "Couldn't update mature mode.")
        setNsfwMode(initialSession.content_mode === "mature")
        return
      }
      setNsfwMode(enabled)
      toast.success(
        enabled
          ? "Mature mode is on. The next narration follows it."
          : "Mature mode is off. The story stays as it was.",
      )
    },
    [initialSession.content_mode, initialSession.id, setNsfwMode],
  )

  // Toggle the mature-mode flag. Turning it on always asks for a 21+ confirmation;
  // the server still refuses unless the account's date of birth says so.
  const handleToggleMature = useCallback(() => {
    if (nsfwMode) {
      void persistMature(false)
      return
    }
    setShowAgeVerification(true)
  }, [nsfwMode, persistMature])

  const confirmAgeVerification = useCallback(() => {
    setShowAgeVerification(false)
    void persistMature(true)
  }, [persistMature])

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
        return Array.isArray(parsed) ? (parsed as string[]) : []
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
  const displayEvents: GameEvent[] = optimisticAction
    ? [
        ...events,
        {
          id: "optimistic-pending",
          session_id: initialSession.id,
          player_id: currentPlayer.id,
          event_type: "player_action",
          message: `**${currentPlayer.character_name || "You"}:** ${optimisticAction}`,
          created_at: new Date().toISOString(),
          dice_data: null,
        } as unknown as GameEvent,
      ]
    : events

  // Multiplayer presence: whose turn is it (only meaningful with >1 seat).
  const isMultiplayer = (initialSession.max_players ?? 1) > 1 && allPlayers.length > 1
  const turnPlayer = currentTurnPlayerId
    ? allPlayers.find((p) => p.id === currentTurnPlayerId)
    : null
  const isMyTurn = !currentTurnPlayerId || currentTurnPlayerId === currentPlayer.id

  return (
    <div className="flex h-dvh overflow-hidden bg-background bg-[radial-gradient(125%_120%_at_50%_0%,oklch(0.17_0.025_75)_0%,oklch(0.13_0.012_255)_42%,oklch(0.11_0.01_255)_100%)]">
      {/* ── Level Up Modal ── */}
      {levelUpReward && (
        <LevelUpModal
          reward={levelUpReward}
          characterName={currentPlayer.character_name || "Hero"}
          characterClass={currentPlayer.character_class || "Adventurer"}
          onClose={() => setLevelUpReward(null)}
        />
      )}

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
        nsfwMode={nsfwMode}
        onClose={() => setLeftSidebarOpen(false)}
        onSelectPanel={handleSelectPanel}
        onToggleEquip={handleToggleEquip}
        onToggleMature={handleToggleMature}
      />

      {/* ══════════════════════════════════════
          MAIN CONTENT AREA
         ══════════════════════════════════════ */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* ── Top bar ── */}
        <GameHeader
          sessionName={initialSession.name || ""}
          currentPlayer={currentPlayer}
          hpPercent={hpPercent}
          inCombat={inCombat}
          leftSidebarOpen={leftSidebarOpen}
          isExiting={isExiting}
          onOpenSidebar={() => setLeftSidebarOpen(true)}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          onSaveAndExit={handleSaveAndExit}
        />

        {/* ── Roll Required Banner ── */}
        {isWaitingForRoll && pendingDiceRoll && (
          <div className="mx-3 mt-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center justify-between gap-2 animate-pulse shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 text-destructive shrink-0" />
              <span className="text-xs text-destructive font-medium">
                Roll <span className="font-mono font-bold">{pendingDiceRoll.dice}</span>
                {pendingDiceRoll.modifier !== 0 && (
                  <span className="text-primary">
                    {pendingDiceRoll.modifier > 0 ? "+" : ""}
                    {pendingDiceRoll.modifier}
                  </span>
                )}{" "}
                for <span className="text-foreground">{pendingDiceRoll.purpose}</span>
                {pendingDiceRoll.dc && (
                  <span className="text-muted-foreground"> · DC {pendingDiceRoll.dc}</span>
                )}
              </span>
            </div>
            <Button
              size="sm"
              variant="destructive"
              className="h-7 text-xs shrink-0"
              onClick={() => {
                setRightPanelContent("dice")
                setMobileDrawerOpen(false)
              }}
            >
              Roll Now
            </Button>
          </div>
        )}

        {/* ── Combat Panel ── */}
        {inCombat && enemies.length > 0 && (
          <CombatPanel enemies={enemies} isInCombat={inCombat} className="mx-3 mt-2 shrink-0" />
        )}

        {quotaPaywall && (
          <div
            className="mx-3 mt-2 p-3 rounded-lg bg-primary/10 border border-primary/30 flex flex-col sm:flex-row sm:items-center gap-3 shrink-0"
            role="status"
          >
            <p className="text-xs text-foreground flex-1">
              {quotaPaywall === "month"
                ? "This month's AI turns are used up. Your story is saved."
                : "Today's free AI turns are used up. Your story is saved, and free turns return at midnight UTC."}
            </p>
            <div className="flex gap-2 shrink-0">
              <Button asChild size="sm" variant="outline" className="h-8 text-xs btn-rune border-0">
                <Link href="/pricing#torchlight">Add turns</Link>
              </Button>
              <Button asChild size="sm" className="h-8 text-xs btn-ember border-0">
                <Link href="/pricing#plan-basic">Subscribe</Link>
              </Button>
            </div>
          </div>
        )}

        {/* ── Error Display ── */}
        {error && (
          <div className="mx-3 mt-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center gap-2 shrink-0">
            <AlertCircle className="size-4 text-destructive shrink-0" />
            <span className="text-xs text-destructive flex-1">{error}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setError(null)}
              className="size-6 shrink-0"
              aria-label="Dismiss error"
            >
              <X className="size-3" />
            </Button>
          </div>
        )}

        {/* ── Adventure Log ── */}
        <div className="flex-1 min-h-0 px-3 pt-2 pb-0">
          <Card className="h-full flex flex-col bg-card/50 border-border overflow-hidden">
            <CardHeader className="py-2.5 px-4 border-b border-border shrink-0">
              <CardTitle className="flex items-center gap-2 text-sm font-display tracking-wide">
                <Sparkles className="size-4 text-primary" />
                Adventure Log
                {events.length > 0 && (
                  <Badge variant="secondary" className="text-[10px] ml-auto">
                    {events.length} events
                  </Badge>
                )}
                <GameSettingsPanel
                  onMatureChange={(enabled) =>
                    enabled ? setShowAgeVerification(true) : void persistMature(false)
                  }
                />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 p-0">
              {isInitializing ? (
                <div className="p-4 space-y-4">
                  {/* DM header skeleton */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
                    <Skeleton className="size-8 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-24 rounded-full" />
                      <Skeleton className="h-3.5 w-full rounded-full" />
                      <Skeleton className="h-3.5 w-5/6 rounded-full" />
                      <Skeleton className="h-3.5 w-3/4 rounded-full" />
                    </div>
                  </div>
                  {/* Player action skeleton */}
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-chart-5/20 bg-chart-5/5">
                    <Skeleton className="size-6 rounded-full shrink-0" />
                    <Skeleton className="h-3 flex-1 rounded-full" />
                  </div>
                  {/* Second narration skeleton */}
                  <div className="flex items-center gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
                    <Skeleton className="size-8 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-24 rounded-full" />
                      <Skeleton className="h-3.5 w-full rounded-full" />
                      <Skeleton className="h-3.5 w-4/5 rounded-full" />
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin text-primary" />
                      <p className="font-display text-sm text-primary">
                        The Dungeon Master is setting the stage…
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Your unique world is being created
                    </p>
                  </div>
                </div>
              ) : (
                <NarrationPanel
                  events={displayEvents}
                  isLoading={isSending && !streamingNarration}
                  streamingText={streamingNarration}
                  ref={scrollRef}
                  enableVoice={gameSettings.enableVoice}
                  enableImages={gameSettings.enableImages}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Multiplayer turn presence ── */}
        {isMultiplayer && turnPlayer && (
          <div className="px-3 pt-2 shrink-0">
            <div
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs flex items-center gap-2",
                isMyTurn
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-muted/40 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  isMyTurn ? "bg-primary animate-pulse" : "bg-muted-foreground/60",
                )}
              />
              {isMyTurn
                ? "Your turn — take your action."
                : `Waiting for ${turnPlayer.character_name || "another adventurer"}…`}
            </div>
          </div>
        )}

        {/* ── Quick Actions ── */}
        <div className="px-3 pt-2 shrink-0">
          <QuickActions
            onAction={handleSendAction}
            isLoading={isSending || isInitializing}
            inCombat={inCombat}
          />
        </div>

        {/* ── Action Input ── */}
        <div className="p-3 pt-2 border-t border-border bg-card/30 shrink-0">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder={isWaitingForRoll ? "Complete the dice roll first..." : "What do you do?"}
              value={playerAction}
              onChange={(e) => setPlayerAction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSendAction()
                }
              }}
              disabled={isSending || isInitializing || isWaitingForRoll}
              className="flex-1 bg-input border-border text-base"
              aria-label="Player action"
            />
            <Button
              onClick={() => handleSendAction()}
              disabled={isSending || isInitializing || isWaitingForRoll || !playerAction.trim()}
              size="icon"
              className="shrink-0"
              aria-label="Send action"
            >
              {isSending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </Button>
          </div>
        </div>
      </main>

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

          <ToolPanelBody
            content={rightPanelContent}
            sessionId={initialSession.id}
            currentPlayer={currentPlayer}
            inventory={inventory}
            playerSpells={playerSpells}
            currentLocation={currentLocation}
            pendingDiceRoll={pendingDiceRoll}
            onRoll={handleDiceRoll}
            onAutoRoll={autoRollAndContinue}
            onTravel={handleTravel}
            onCastSpell={handleCastSpell}
            onToggleEquip={handleToggleEquip}
            onClose={() => setRightPanelContent(null)}
            includeInventory
          />
        </aside>
      )}

      {/* ══════════════════════════════════════
          MOBILE BOTTOM DRAWER (character/tools)
         ══════════════════════════════════════ */}
      <Drawer open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <DrawerContent className="h-[75dvh] flex flex-col">
          <DrawerTitle className="sr-only">Character & Tools</DrawerTitle>
          <MobileDrawerContent
            mobileDrawerTab={mobileDrawerTab}
            setMobileDrawerTab={setMobileDrawerTab}
            currentPlayer={currentPlayer}
            inventory={inventory}
            allPlayers={allPlayers}
            playerSpells={playerSpells}
            isWaitingForRoll={isWaitingForRoll}
            nsfwMode={nsfwMode}
            onToggleMature={handleToggleMature}
            setRightPanelContent={setRightPanelContent}
            setMobileDrawerOpen={setMobileDrawerOpen}
            effectiveAC={effectiveAC}
            onToggleEquip={handleToggleEquip}
          />
        </DrawerContent>
      </Drawer>

      {/* ══════════════════════════════════════
          MOBILE TOOL SHEET (dice/map/spells)
         ══════════════════════════════════════ */}
      <Sheet
        open={!!rightPanelContent && typeof window !== "undefined" && window.innerWidth < 768}
        onOpenChange={(open) => {
          if (!open) setRightPanelContent(null)
        }}
      >
        <SheetContent side="bottom" className="h-[80dvh] flex flex-col p-0">
          <SheetTitle className="sr-only">
            {rightPanelContent === "dice"
              ? "Dice Roller"
              : rightPanelContent === "map"
                ? "World Map"
                : "Spellbook"}
          </SheetTitle>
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
          <div className="flex-1 overflow-auto">
            {rightPanelContent && (
              <ToolPanelBody
                content={rightPanelContent}
                sessionId={initialSession.id}
                currentPlayer={currentPlayer}
                inventory={inventory}
                playerSpells={playerSpells}
                currentLocation={currentLocation}
                pendingDiceRoll={pendingDiceRoll}
                onRoll={handleDiceRoll}
                onAutoRoll={autoRollAndContinue}
                onTravel={handleTravel}
                onCastSpell={handleCastSpell}
                onToggleEquip={handleToggleEquip}
                onClose={() => setRightPanelContent(null)}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

// ─── Helper Functions ────────────────────────────────────────────────────────

function extractEnemiesFromMessage(message: string): Enemy[] {
  const enemies: Enemy[] = []
  const enemyPattern = /([A-Z][a-zA-Z\s]+)\s*\(AC\s*(\d+),?\s*HP\s*(\d+)\/(\d+)\)/gi
  let match
  while ((match = enemyPattern.exec(message)) !== null) {
    enemies.push({
      name: match[1].trim(),
      current_hp: Number.parseInt(match[3]),
      max_hp: Number.parseInt(match[4]),
      armor_class: Number.parseInt(match[2]),
    })
  }
  return enemies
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
    reward.features.push(
      "Ability Score Improvement: Choose two ability scores to increase by 1, or one by 2.",
    )
  }

  switch (characterClass) {
    case "Fighter":
      if (level === 2)
        reward.new_abilities.push("Action Surge: Take an additional action once per rest")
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
