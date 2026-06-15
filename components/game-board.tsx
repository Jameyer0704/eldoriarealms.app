"use client"

/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useRef, useCallback } from "react"
import type { GameSession, Player, GameEvent, InventoryItem, Enemy, LevelUpReward } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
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
  Menu,
  X,
  ChevronLeft,
  User,
  Users,
  Swords,
  DoorOpen,
} from "lucide-react"
import {
  getGameEvents,
  getGameEventsSince,
  sendPlayerAction,
  initializeGameStory,
  resolvePendingRoll,
} from "@/app/actions/game-engine-actions"
import { parseRollRequest } from "@/lib/game/roll-request"
import { useGameEvents } from "@/hooks/useGameEvents"
import { getSessionPlayers } from "@/app/actions/character-actions"
import { getMyPlayer, pauseGameSession, resumeGameSession } from "@/app/actions/game-actions"
import { getPlayerInventory, setItemEquipped } from "@/app/actions/inventory-actions"
import { effectiveArmorClass } from "@/lib/game/inventory"
import { latestEventCursor, mergeEventsById } from "@/lib/game/events"
import { DiceRoller } from "@/components/dice-roller"
import { WorldMap } from "@/components/world-map"
import { Spellbook } from "@/components/spellbook"
import { LevelUpModal } from "@/components/level-up-modal"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

// HUD Components
import {
  CharacterPanel,
  InventoryPanel,
  PartyPanel,
  CombatPanel,
  QuickActions,
  NarrationPanel,
} from "@/components/hud"
import { GameSettingsPanel } from "@/components/hud/settings-panel"
import { useGameSettingsSafe } from "@/contexts/game-settings"

interface DicePanelContentProps {
  pendingDiceRoll: { dice: string; modifier: number; purpose: string; dc?: number } | null
  sessionId: string
  onRoll: (result: { expression: string; dice: { value: number }[]; total: number }) => Promise<void>
  onAutoRoll?: () => Promise<void>
}

function DicePanelContent({ pendingDiceRoll, sessionId, onRoll, onAutoRoll }: DicePanelContentProps) {
  return (
    <div className="flex-1 overflow-auto">
      {pendingDiceRoll && (
        <div className="p-3 bg-destructive/10 border-b border-destructive/30">
          <div className="text-destructive font-bold text-sm mb-1 flex items-center gap-2">
            <AlertCircle className="size-4" />
            Roll Required!
          </div>
          <div className="text-foreground text-xs space-y-1">
            <div>
              <span className="text-muted-foreground">Roll:</span>{" "}
              <span className="font-mono">{pendingDiceRoll.dice}</span>
              {pendingDiceRoll.modifier !== 0 && (
                <span className="text-primary">
                  {pendingDiceRoll.modifier > 0 ? "+" : ""}
                  {pendingDiceRoll.modifier}
                </span>
              )}
            </div>
            <div>
              <span className="text-muted-foreground">For:</span> {pendingDiceRoll.purpose}
            </div>
            {pendingDiceRoll.dc && (
              <div>
                <span className="text-muted-foreground">DC:</span> {pendingDiceRoll.dc}
              </div>
            )}
          </div>
          {onAutoRoll && (
            <Button
              size="sm"
              variant="destructive"
              className="mt-2 w-full text-xs"
              onClick={onAutoRoll}
            >
              🎲 Auto-Roll &amp; Continue
            </Button>
          )}
        </div>
      )}
      <div className="p-3">
        <DiceRoller sessionId={sessionId} onRoll={onRoll} />
      </div>
    </div>
  )
}

interface MobileDrawerContentProps {
  mobileDrawerTab: "character" | "inventory" | "party" | "tools"
  setMobileDrawerTab: (tab: "character" | "inventory" | "party" | "tools") => void
  currentPlayer: Player
  inventory: InventoryItem[]
  allPlayers: Player[]
  playerSpells: string[]
  isWaitingForRoll: boolean
  nsfwMode: boolean
  setNsfwMode: (val: boolean) => void
  setRightPanelContent: (val: "dice" | "map" | "spellbook" | "inventory" | null) => void
  setMobileDrawerOpen: (val: boolean) => void
  setShowAgeVerification: (val: boolean) => void
  effectiveAC: number
  onToggleEquip: (itemId: string, equipped: boolean) => void
}

function MobileDrawerContent({
  mobileDrawerTab,
  setMobileDrawerTab,
  currentPlayer,
  inventory,
  allPlayers,
  playerSpells,
  isWaitingForRoll,
  nsfwMode,
  setNsfwMode,
  setRightPanelContent,
  setMobileDrawerOpen,
  setShowAgeVerification,
  effectiveAC,
  onToggleEquip,
}: MobileDrawerContentProps) {
  return (
    <Tabs
      value={mobileDrawerTab}
      onValueChange={(v) => setMobileDrawerTab(v as "character" | "inventory" | "party" | "tools")}
      className="flex flex-col h-full"
    >
      <TabsList className="w-full rounded-none border-b border-border h-11 shrink-0">
        <TabsTrigger value="character" className="flex-1 gap-1.5 text-xs">
          <User className="size-3.5" />
          <span className="hidden xs:inline">Character</span>
        </TabsTrigger>
        <TabsTrigger value="inventory" className="flex-1 gap-1.5 text-xs">
          <Package className="size-3.5" />
          <span className="hidden xs:inline">Items</span>
        </TabsTrigger>
        <TabsTrigger value="party" className="flex-1 gap-1.5 text-xs" disabled={allPlayers.length <= 1}>
          <Users className="size-3.5" />
          <span className="hidden xs:inline">Party</span>
        </TabsTrigger>
        <TabsTrigger value="tools" className="flex-1 gap-1.5 text-xs">
          <Dice6 className="size-3.5" />
          <span className="hidden xs:inline">Tools</span>
        </TabsTrigger>
      </TabsList>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <TabsContent value="character" className="m-0 p-3">
          <CharacterPanel player={currentPlayer} effectiveArmorClass={effectiveAC} />
        </TabsContent>
        <TabsContent value="inventory" className="m-0 p-3">
          <InventoryPanel items={inventory} onToggleEquip={onToggleEquip} />
        </TabsContent>
        <TabsContent value="party" className="m-0 p-3">
          {allPlayers.length > 1 && (
            <PartyPanel players={allPlayers} currentPlayerId={currentPlayer.id} />
          )}
        </TabsContent>
        <TabsContent value="tools" className="m-0">
          <div className="p-3 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRightPanelContent("map"); setMobileDrawerOpen(false) }}
                className="flex-col h-auto py-3 gap-1"
                aria-label="Open world map"
              >
                <Map className="size-5" />
                <span className="text-[11px]">Map</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRightPanelContent("spellbook"); setMobileDrawerOpen(false) }}
                className="flex-col h-auto py-3 gap-1"
                disabled={playerSpells.length === 0}
                aria-label="Open spellbook"
              >
                <BookOpen className="size-5" />
                <span className="text-[11px]">Spells</span>
              </Button>
              <Button
                variant={isWaitingForRoll ? "destructive" : "outline"}
                size="sm"
                onClick={() => { setRightPanelContent("dice"); setMobileDrawerOpen(false) }}
                className={cn("flex-col h-auto py-3 gap-1", isWaitingForRoll && "animate-pulse")}
                aria-label={isWaitingForRoll ? "Roll required — open dice roller" : "Open dice roller"}
              >
                <Dice6 className="size-5" />
                <span className="text-[11px]">Dice</span>
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!nsfwMode && !localStorage.getItem("dnd_age_verified")) {
                  setShowAgeVerification(true)
                } else {
                  setNsfwMode(!nsfwMode)
                }
              }}
              className={cn("w-full", nsfwMode && "bg-destructive/20 border-destructive text-destructive")}
            >
              {nsfwMode ? "Mature Mode ON" : "PG-13 Mode"}
            </Button>
          </div>
        </TabsContent>
      </div>
    </Tabs>
  )
}

interface GameBoardProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function GameBoard({
  session: initialSession,
  currentPlayer: initialPlayer,
  allPlayers: initialPlayers,
}: GameBoardProps) {
  const gameSettings = useGameSettingsSafe()

  // Core state
  const [currentPlayer, setCurrentPlayer] = useState(initialPlayer)
  const [allPlayers, setAllPlayers] = useState(initialPlayers)
  const [events, setEvents] = useState<GameEvent[]>([])
  const [playerAction, setPlayerAction] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)
  // Multiplayer turn (from SSE sync); null = unclaimed / solo.
  const [currentTurnPlayerId, setCurrentTurnPlayerId] = useState<string | null>(
    initialSession.current_turn_player_id ?? null,
  )
  // Optimistic echo of the player's own action while the DM responds.
  const [optimisticAction, setOptimisticAction] = useState<string | null>(null)

  // Desktop sidebar state
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  const [rightPanelContent, setRightPanelContent] = useState<"dice" | "map" | "spellbook" | "inventory" | null>(null)

  // Mobile drawer state
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [mobileDrawerTab, setMobileDrawerTab] = useState<"character" | "inventory" | "party" | "tools">("character")

  // Game state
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
  // Current location for WorldMap — initialized from player data, updated on travel
  const [currentLocation, setCurrentLocation] = useState(initialPlayer.location ?? "Rivervale")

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

  // Refs
  const scrollRef = useRef<HTMLDivElement>(null)
  const initAttempted = useRef(false)
  const eventCursorRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // Always-fresh handle to loadGameData for the SSE callback (loadGameData is
  // re-created each render; the ref avoids reconnecting the stream every time).
  const loadGameDataRef = useRef<() => void>(() => {})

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
  }, [initialSession.id])

  // Real-time updates via SSE (replaces the old 5s poll). The stream pushes
  // new game events and change-only sync frames; each triggers a data refresh
  // through the ref so we don't re-establish the connection on every render.
  const { isConnected: sseConnected } = useGameEvents({
    sessionId: initialSession.id,
    playerToken: currentPlayer?.id || "",
    enabled: !isInitializing && !!currentPlayer?.id,
    onEvent: () => loadGameDataRef.current(),
    onSync: (sync) => {
      setCurrentTurnPlayerId((sync as { currentTurnPlayerId?: string | null }).currentTurnPlayerId ?? null)
      loadGameDataRef.current()
    },
  })

  // Safety net: SSE can silently stall behind some proxies. Poll slowly while
  // connected (30s) as a backstop, faster (5s) when the stream is down.
  useEffect(() => {
    if (isInitializing) return
    const interval = setInterval(() => loadGameDataRef.current(), sseConnected ? 30000 : 5000)
    return () => clearInterval(interval)
  }, [isInitializing, sseConnected])

  // Auto-scroll on new events
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [events])

  // Combat detection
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
        setLevelUpReward(generateLevelUpReward(newLevel, currentPlayer.character_class || "Fighter"))
      }
    }
  }, [events, currentPlayer.character_class])

  // Dice roll detection
  useEffect(() => {
    const lastNarration = [...events].reverse().find((e) => e.event_type === "narration")
    if (!lastNarration) return
    const rollReq = parseRollRequest(lastNarration.message)
    if (rollReq) {
      const { dice, modifier, purpose, dc } = rollReq
      const rollResultExists = events.some(
        (e) => e.event_type === "dice_roll" && e.message.includes(purpose) && e.created_at > lastNarration.created_at,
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
  }, [events])

  const loadGameData = async () => {
    try {
      const [updatedPlayer, updatedPlayers, updatedEvents, updatedInventory] = await Promise.all([
        getMyPlayer(initialSession.id),
        getSessionPlayers(initialSession.id),
        eventCursorRef.current
          ? getGameEventsSince(initialSession.id, eventCursorRef.current)
          : getGameEvents(initialSession.id),
        getPlayerInventory(initialSession.id),
      ])
      if (updatedPlayer) {
        setCurrentPlayer(updatedPlayer)
        if (updatedPlayer.location) setCurrentLocation(updatedPlayer.location)
      }
      setAllPlayers(updatedPlayers)
      setEvents((existingEvents) => {
        const mergedEvents = eventCursorRef.current
          ? mergeEventsById(existingEvents, updatedEvents.map(e => ({
              ...e,
              event_type: e.event_type,
              created_at: e.created_at.toISOString(),
            } as unknown as GameEvent)))
          : updatedEvents.map(e => ({
              ...e,
              event_type: e.event_type,
              created_at: e.created_at.toISOString(),
            } as unknown as GameEvent))
        eventCursorRef.current = latestEventCursor(mergedEvents)
        return mergedEvents
      })
      setInventory(updatedInventory)
    } catch {
      // silent fail — next poll will retry
    }
  }

  // Keep the SSE callback pointed at the latest loadGameData closure.
  useEffect(() => {
    loadGameDataRef.current = loadGameData
  })

  /**
   * Resolve the pending roll server-side. The server re-derives the roll
   * request from the DM's last narration, rolls with crypto RNG, applies the
   * outcome, and continues the story — the client never supplies dice values
   * (anti-cheat). The visual dice in the panel are flavor only; the
   * authoritative result appears as a dice_roll event in the feed.
   */
  const handleDiceRoll = useCallback(
    async (_result?: { expression: string; dice: { value: number }[]; total: number }) => {
      if (!pendingDiceRoll) return
      setIsSending(true)
      setError(null)
      try {
        await resolvePendingRoll(initialSession.id)
        setPendingDiceRoll(null)
        setIsWaitingForRoll(false)
        await loadGameData()
      } catch (err) {
        if (err instanceof Error && err.message === "CHARACTER_DEATH") {
          setError("Your character has died. Returning to lobby...")
          setTimeout(() => { window.location.href = "/" }, 3000)
          return
        }
        setError("Failed to process roll")
      } finally {
        setIsSending(false)
      }
    },
    [pendingDiceRoll, initialSession.id],
  )

  // Same server-side resolution; surfaced as "🎲 Auto-Roll & Continue".
  const autoRollAndContinue = handleDiceRoll

  const handleSendAction = useCallback(
    async (actionText?: string) => {
      if (isWaitingForRoll) {
        setError("Complete the dice roll first — or tap \"🎲 Auto-Roll & Continue\" in the dice panel.")
        setRightPanelContent("dice")
        return
      }
      // Capture the action text BEFORE clearing the input
      const action = (actionText || playerAction).trim()
      if (!action || isSending) return
      setIsSending(true)
      setError(null)
      // Clear input only now — after we've captured the action
      setPlayerAction("")
      // Optimistic echo: show the player's line immediately while the DM thinks.
      setOptimisticAction(action)
      try {
        await sendPlayerAction(initialSession.id, action, nsfwMode)
        // The real player_action event is now persisted; drop the optimistic
        // echo before refreshing so it can't briefly duplicate.
        setOptimisticAction(null)
        await loadGameData()
      } catch (err) {
        setOptimisticAction(null)
        if (err instanceof Error && err.message === "CHARACTER_DEATH") {
          setError("Your character has died. Returning to lobby...")
          setTimeout(() => { window.location.href = "/" }, 3000)
          return
        }
        // Non-fatal DM error: restore the input so the player can retry
        setPlayerAction(action)
        if (err instanceof Error && err.message === "AI_QUOTA_EXCEEDED") {
          setError("You've used all your AI turns for this month. Visit the Pricing page to upgrade your plan and keep adventuring.")
        } else if (err instanceof Error && err.message === "NOT_YOUR_TURN") {
          setError("It's not your turn yet — wait for your party member to finish their action.")
        } else if (err instanceof Error && err.message === "RATE_LIMITED") {
          setError("Slow down, adventurer — too many actions in the last minute.")
        } else if (err instanceof Error && err.message === "DM_UNAVAILABLE") {
          setError("The Dungeon Master is catching their breath — tap Send to try again.")
        } else {
          setError("Something went wrong. Tap Send to try again.")
        }
      } finally {
        setIsSending(false)
      }
    },
    [isWaitingForRoll, playerAction, isSending, initialSession.id, nsfwMode],
  )

  const handleCastSpell = (spell: string) => {
    handleSendAction(`I cast ${spell}!`)
    setRightPanelContent(null)
  }

  const handleToggleEquip = useCallback(async (itemId: string, equipped: boolean) => {
    try {
      await setItemEquipped(initialSession.id, itemId, equipped)
      await loadGameData()
    } catch {
      setError("Failed to update item equip state")
    }
  }, [initialSession.id])

  const handleTravel = (locationName: string) => {
    setCurrentLocation(locationName)
    handleSendAction(`I travel to ${locationName}`)
    setRightPanelContent(null)
  }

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
  const effectiveAC = effectiveArmorClass(currentPlayer.armor_class, inventory)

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

  // DicePanelContent and MobileDrawerContent are defined as module-level
  // components above GameBoard to avoid the react/no-unstable-nested-components lint error.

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
      {showAgeVerification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <Card className="w-full max-w-sm">
            <CardHeader>
              <CardTitle className="text-primary font-display">Age Verification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Enabling 18+ Mature Content Mode requires age verification.
              </p>
              <p className="text-foreground font-medium text-sm">Are you 18 years of age or older?</p>
              <div className="flex gap-3">
                <Button
                  onClick={() => {
                    localStorage.setItem("dnd_age_verified", "true")
                    setNsfwMode(true)
                    setShowAgeVerification(false)
                  }}
                  className="flex-1"
                >
                  Yes, I am 18+
                </Button>
                <Button onClick={() => setShowAgeVerification(false)} variant="outline" className="flex-1">
                  Go Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ══════════════════════════════════════
          DESKTOP LEFT SIDEBAR (hidden on mobile)
         ══════════════════════════════════════ */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-sidebar/80 backdrop-blur-sm transition-all duration-300 shrink-0",
          leftSidebarOpen ? "w-72 lg:w-80" : "w-0 overflow-hidden border-r-0",
        )}
      >
        {leftSidebarOpen && (
          <div className="flex flex-col h-full">
            {/* Sidebar header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-sidebar-border shrink-0">
              <h2 className="text-sm font-semibold font-display text-sidebar-foreground tracking-wide">
                {currentPlayer.character_name || "Adventurer"}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLeftSidebarOpen(false)}
                className="size-7"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft className="size-4" />
              </Button>
            </div>

            <ScrollArea className="flex-1 min-h-0">
              <div className="p-3 space-y-3">
                <CharacterPanel player={currentPlayer} effectiveArmorClass={effectiveAC} />

                {/* Tool Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: "map" as const, icon: Map, label: "Map" },
                    { key: "spellbook" as const, icon: BookOpen, label: "Spells", disabled: playerSpells.length === 0 },
                    { key: "dice" as const, icon: Dice6, label: "Dice", pulse: isWaitingForRoll },
                    { key: "inventory" as const, icon: Package, label: "Items" },
                  ].map(({ key, icon: Icon, label, disabled, pulse }) => (
                    <Button
                      key={key}
                      variant={rightPanelContent === key ? "default" : "outline"}
                      size="sm"
                      onClick={() => setRightPanelContent(rightPanelContent === key ? null : key)}
                      className={cn(
                        "h-auto py-2 flex-col gap-1",
                        rightPanelContent !== key && "bg-muted/30 hover:bg-muted/50 border-border",
                        pulse && "animate-pulse border-destructive",
                      )}
                      disabled={disabled}
                      aria-label={`Open ${label}`}
                      aria-pressed={rightPanelContent === key}
                    >
                      <Icon className="size-4" />
                      <span className="text-[10px]">{label}</span>
                    </Button>
                  ))}
                </div>

                {allPlayers.length > 1 && (
                  <PartyPanel players={allPlayers} currentPlayerId={currentPlayer.id} />
                )}
                <InventoryPanel items={inventory} onToggleEquip={handleToggleEquip} />

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!nsfwMode && !localStorage.getItem("dnd_age_verified")) {
                      setShowAgeVerification(true)
                    } else {
                      setNsfwMode(!nsfwMode)
                    }
                  }}
                  className={cn(
                    "w-full text-xs",
                    nsfwMode && "bg-destructive/20 border-destructive text-destructive",
                  )}
                >
                  {nsfwMode ? "Mature Mode ON" : "PG-13 Mode"}
                </Button>
              </div>
            </ScrollArea>
          </div>
        )}
      </aside>

      {/* ══════════════════════════════════════
          MAIN CONTENT AREA
         ══════════════════════════════════════ */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* ── Top bar ── */}
        <header className="flex items-center justify-between px-3 py-2 border-b border-border bg-card/50 shrink-0">
          {/* Left: sidebar toggle or mobile menu */}
          <div className="flex items-center gap-2">
            {/* Desktop sidebar toggle */}
            {!leftSidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLeftSidebarOpen(true)}
                className="hidden md:flex size-8"
                aria-label="Open sidebar"
              >
                <Menu className="size-4" />
              </Button>
            )}
            {/* Mobile drawer toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileDrawerOpen(true)}
              className="flex md:hidden size-8"
              aria-label="Open character panel"
            >
              <Menu className="size-4" />
            </Button>

            <h1 className="font-display text-sm font-semibold text-primary tracking-wider hidden sm:block">
              {initialSession.name || "Eldoria"}
            </h1>
          </div>

          {/* Center: HP bar (always visible) */}
          <div className="flex items-center gap-2 flex-1 max-w-48 mx-3">
            <span className="text-[10px] text-muted-foreground whitespace-nowrap">
              {currentPlayer.hit_points}/{currentPlayer.max_hit_points} HP
            </span>
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  hpPercent > 50 ? "bg-accent" : hpPercent > 25 ? "bg-primary" : "bg-destructive animate-pulse",
                )}
                style={{ width: `${Math.max(0, Math.min(100, hpPercent))}%` }}
              />
            </div>
          </div>

          {/* Right: combat badge + level + save/exit */}
          <div className="flex items-center gap-2">
            {inCombat && (
              <Badge variant="destructive" className="text-[10px] animate-pulse hidden sm:flex">
                <Swords className="size-3 mr-1" />
                Combat
              </Badge>
            )}
            <Badge variant="outline" className="text-[10px] hidden sm:flex max-w-28 truncate">
              Lv {currentPlayer.level} · {currentPlayer.character_class}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSaveAndExit}
              disabled={isExiting}
              className="h-8 px-2 text-xs text-muted-foreground hover:text-primary"
              aria-label="Save and exit to lobby"
            >
              {isExiting ? (
                <Loader2 className="size-3.5 animate-spin sm:mr-1.5" />
              ) : (
                <DoorOpen className="size-3.5 sm:mr-1.5" />
              )}
              <span className="hidden sm:inline">Save &amp; Exit</span>
            </Button>
          </div>
        </header>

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
              onClick={() => { setRightPanelContent("dice"); setMobileDrawerOpen(false) }}
            >
              Roll Now
            </Button>
          </div>
        )}

        {/* ── Combat Panel ── */}
        {inCombat && enemies.length > 0 && (
          <CombatPanel enemies={enemies} isInCombat={inCombat} className="mx-3 mt-2 shrink-0" />
        )}

        {/* ── Error Display ── */}
        {error && (
          <div className="mx-3 mt-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center gap-2 shrink-0">
            <AlertCircle className="size-4 text-destructive shrink-0" />
            <span className="text-xs text-destructive flex-1">{error}</span>
            <Button variant="ghost" size="icon" onClick={() => setError(null)} className="size-6 shrink-0" aria-label="Dismiss error">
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
                <GameSettingsPanel />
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
                      <p className="font-display text-sm text-primary">The Dungeon Master is setting the stage…</p>
                    </div>
                    <p className="text-xs text-muted-foreground">Your unique world is being created</p>
                  </div>
                </div>
              ) : (
                <NarrationPanel events={displayEvents} isLoading={isSending} ref={scrollRef} enableVoice={gameSettings.enableVoice} enableImages={gameSettings.enableImages} />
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
              <span className={cn("size-1.5 rounded-full", isMyTurn ? "bg-primary animate-pulse" : "bg-muted-foreground/60")} />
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
              {isSending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </Button>
          </div>
        </div>
      </main>

      {/* ══════════════════════════════════════
          DESKTOP RIGHT PANEL
         ═════════════════════════════════���════ */}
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

          {rightPanelContent === "dice" && (
            <DicePanelContent
              pendingDiceRoll={pendingDiceRoll}
              sessionId={initialSession.id}
              onRoll={handleDiceRoll}
              onAutoRoll={pendingDiceRoll ? autoRollAndContinue : undefined}
            />
          )}
          {rightPanelContent === "map" && (
            <WorldMap
              currentLocation={currentLocation}
              onLocationSelect={handleTravel}
              onClose={() => setRightPanelContent(null)}
            />
          )}
          {rightPanelContent === "spellbook" && playerSpells.length > 0 && (
            <Spellbook
              spells={playerSpells}
              characterClass={currentPlayer.character_class || ""}
              onCastSpell={handleCastSpell}
              onClose={() => setRightPanelContent(null)}
            />
          )}
          {rightPanelContent === "inventory" && (
            <div className="flex-1 min-h-0 overflow-y-auto p-3">
              <InventoryPanel items={inventory} onToggleEquip={handleToggleEquip} />
            </div>
          )}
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
            setNsfwMode={setNsfwMode}
            setRightPanelContent={setRightPanelContent}
            setMobileDrawerOpen={setMobileDrawerOpen}
            setShowAgeVerification={setShowAgeVerification}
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
        onOpenChange={(open) => { if (!open) setRightPanelContent(null) }}
      >
        <SheetContent side="bottom" className="h-[80dvh] flex flex-col p-0">
          <SheetTitle className="sr-only">
            {rightPanelContent === "dice" ? "Dice Roller" : rightPanelContent === "map" ? "World Map" : "Spellbook"}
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
            <Button variant="ghost" size="icon" onClick={() => setRightPanelContent(null)} className="size-7" aria-label="Close panel">
              <X className="size-4" />
            </Button>
          </div>
          <div className="flex-1 overflow-auto">
            {rightPanelContent === "dice" && (
              <DicePanelContent
                pendingDiceRoll={pendingDiceRoll}
                sessionId={initialSession.id}
                onRoll={handleDiceRoll}
                onAutoRoll={pendingDiceRoll ? autoRollAndContinue : undefined}
              />
            )}
            {rightPanelContent === "map" && (
              <WorldMap
                currentLocation={currentLocation}
                onLocationSelect={handleTravel}
                onClose={() => setRightPanelContent(null)}
              />
            )}
            {rightPanelContent === "spellbook" && playerSpells.length > 0 && (
              <Spellbook
                spells={playerSpells}
                characterClass={currentPlayer.character_class || ""}
                onCastSpell={handleCastSpell}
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
