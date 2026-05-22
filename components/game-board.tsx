"use client"

/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useRef, useCallback } from "react"
import type { GameSession, Player, GameEvent, InventoryItem, Enemy, LevelUpReward } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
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
  ChevronRight,
} from "lucide-react"
import {
  getGameEvents,
  getGameEventsSince,
  sendPlayerAction,
  initializeGameStory,
  rollDice,
} from "@/app/actions/game-engine-actions"
import { getSessionPlayers } from "@/app/actions/character-actions"
import { getPlayerByToken } from "@/app/actions/game-actions"
import { getPlayerInventory } from "@/app/actions/inventory-actions"
import { latestEventCursor, mergeEventsById } from "@/lib/game/events"
import { DiceRoller } from "@/components/dice-roller"
import { WorldMap } from "@/components/world-map"
import { Spellbook } from "@/components/spellbook"
import { LevelUpModal } from "@/components/level-up-modal"
import { cn } from "@/lib/utils"

// HUD Components
import { 
  CharacterPanel, 
  InventoryPanel, 
  PartyPanel, 
  CombatPanel,
  QuickActions,
  NarrationPanel,
} from "@/components/hud"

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
  const currentPlayerToken = initialPlayer.player_token || ""
  
  // Core state
  const [currentPlayer, setCurrentPlayer] = useState(initialPlayer)
  const [allPlayers, setAllPlayers] = useState(initialPlayers)
  const [events, setEvents] = useState<GameEvent[]>([])
  const [playerAction, setPlayerAction] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  // UI state
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  const [rightPanelContent, setRightPanelContent] = useState<"dice" | "map" | "spellbook" | "inventory" | null>(null)
  const [inCombat, setInCombat] = useState(false)
  const [nsfwMode, setNsfwMode] = useState(false)

  // Dice roll state
  const [pendingDiceRoll, setPendingDiceRoll] = useState<{
    dice: string
    modifier: number
    purpose: string
    dc?: number
  } | null>(null)
  const [isWaitingForRoll, setIsWaitingForRoll] = useState(false)

  // Combat & Level state
  const [enemies, setEnemies] = useState<Enemy[]>([])
  const [levelUpReward, setLevelUpReward] = useState<LevelUpReward | null>(null)
  const [showAgeVerification, setShowAgeVerification] = useState(false)

  // Refs
  const scrollRef = useRef<HTMLDivElement>(null)
  const initAttempted = useRef(false)
  const eventCursorRef = useRef<string | null>(null)

  // Initialize game
  useEffect(() => {
    const initGame = async () => {
      if (initAttempted.current) return
      initAttempted.current = true

      setIsInitializing(true)
      try {
        const existingEvents = await getGameEvents(initialSession.id)
        if (existingEvents.length === 0) {
          await initializeGameStory(initialSession.id, currentPlayerToken)
        }
        await loadGameData()
      } catch (err) {
        console.error("Failed to initialize game:", err)
        setError(err instanceof Error ? err.message : "Failed to start adventure")
      } finally {
        setIsInitializing(false)
      }
    }
    initGame()
  }, [initialSession.id])

  // Polling for updates
  useEffect(() => {
    if (!isInitializing) {
      const interval = setInterval(loadGameData, 5000)
      return () => clearInterval(interval)
    }
  }, [isInitializing])

  // Auto-scroll on new events
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [events])

  // Detect combat state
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
        if (extractedEnemies.length > 0) {
          setEnemies(extractedEnemies)
        }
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
        const reward = generateLevelUpReward(newLevel, currentPlayer.character_class || "Fighter")
        setLevelUpReward(reward)
      }
    }
  }, [events, currentPlayer.character_class])

  // Dice roll detection
  useEffect(() => {
    const lastNarration = [...events].reverse().find((e) => e.event_type === "narration")
    if (!lastNarration) return

    const rollRequestMatch = lastNarration.message.match(
      /🎲\s*ROLL:\s*(d\d+)([+-]\d+)?\s*for\s*([^(]+)(?:$$DC\s*(\d+)$$)?/i,
    )

    if (rollRequestMatch) {
      const [, baseDice, modifierStr, purposeStr, dcStr] = rollRequestMatch
      const modifier = modifierStr ? Number.parseInt(modifierStr) : 0
      const purpose = purposeStr.trim()
      const dc = dcStr ? Number.parseInt(dcStr) : undefined

      const rollResultExists = events.some(
        (e) => e.event_type === "dice_roll" && e.message.includes(purpose) && e.created_at > lastNarration.created_at,
      )

      if (!rollResultExists) {
        setPendingDiceRoll({ dice: baseDice, modifier, purpose, dc })
        setIsWaitingForRoll(true)
        setRightPanelContent("dice")
      } else {
        setPendingDiceRoll(null)
        setIsWaitingForRoll(false)
      }
    } else if (isWaitingForRoll && !rollRequestMatch) {
      setPendingDiceRoll(null)
      setIsWaitingForRoll(false)
    }
  }, [events])

  // Data loading
  const loadGameData = async () => {
    try {
      const [updatedPlayer, updatedPlayers, updatedEvents, updatedInventory] = await Promise.all([
        getPlayerByToken(initialSession.id, currentPlayerToken),
        getSessionPlayers(initialSession.id),
        eventCursorRef.current ? getGameEventsSince(initialSession.id, eventCursorRef.current) : getGameEvents(initialSession.id),
        getPlayerInventory(initialSession.id, currentPlayerToken),
      ])

      if (updatedPlayer) setCurrentPlayer(updatedPlayer)
      setAllPlayers(updatedPlayers)
      setEvents((existingEvents) => {
        const mergedEvents = eventCursorRef.current ? mergeEventsById(existingEvents, updatedEvents) : updatedEvents
        eventCursorRef.current = latestEventCursor(mergedEvents)
        return mergedEvents
      })
      setInventory(updatedInventory)
    } catch (err) {
      console.error("Error loading game data:", err)
    }
  }

  // Handlers
  const handleDiceRoll = useCallback(async (result: { expression: string; dice: { value: number }[]; total: number }) => {
    if (!pendingDiceRoll) return

    const diceType = result.expression.toLowerCase()
    if (diceType !== pendingDiceRoll.dice.toLowerCase()) {
      setError(`Wrong dice! Roll ${pendingDiceRoll.dice}, not ${result.expression}`)
      return
    }

    setIsSending(true)
    setError(null)

    try {
      const total = result.total
      const finalTotal = total + pendingDiceRoll.modifier

      const rollResult = await rollDice(
        initialSession.id,
        currentPlayerToken,
        pendingDiceRoll.dice,
        pendingDiceRoll.modifier,
        pendingDiceRoll.purpose,
        pendingDiceRoll.dc,
      )

      const rollOutcome =
        rollResult.success !== undefined ? (rollResult.success ? "SUCCESS" : "FAILURE") : `${rollResult.total}`

      const rollMessage = `[DICE ROLL RESULT] I rolled ${pendingDiceRoll.dice} and got ${total}${pendingDiceRoll.modifier !== 0 ? ` + ${pendingDiceRoll.modifier} = ${finalTotal}` : ""} for ${pendingDiceRoll.purpose}${rollResult.dc ? ` (DC ${rollResult.dc}): ${rollOutcome}` : ""}. What happens?`

      await sendPlayerAction(initialSession.id, currentPlayerToken, rollMessage, nsfwMode)
      setPendingDiceRoll(null)
      setIsWaitingForRoll(false)
      await loadGameData()
    } catch (err) {
      console.error("Failed to process dice roll:", err)
      setError("Failed to process roll")
    } finally {
      setIsSending(false)
    }
  }, [pendingDiceRoll, initialSession.id, currentPlayerToken, nsfwMode])

  const handleSendAction = useCallback(async (actionText?: string) => {
    if (isWaitingForRoll) {
      setError("Complete the dice roll first!")
      setRightPanelContent("dice")
      return
    }

    const action = actionText || playerAction
    if (!action.trim() || isSending) return

    setIsSending(true)
    setError(null)

    try {
      await sendPlayerAction(initialSession.id, currentPlayerToken, action, nsfwMode)
      setPlayerAction("")
      await loadGameData()
    } catch (err) {
      if (err instanceof Error && err.message === "CHARACTER_DEATH") {
        setError("Your character has died. Returning to lobby...")
        setTimeout(() => {
          window.location.href = "/"
        }, 3000)
        return
      }
      setError(err instanceof Error ? err.message : "Failed to send action")
    } finally {
      setIsSending(false)
    }
  }, [isWaitingForRoll, playerAction, isSending, initialSession.id, currentPlayerToken, nsfwMode])

  const handleCastSpell = (spell: string) => {
    handleSendAction(`I cast ${spell}!`)
    setRightPanelContent(null)
  }

  const handleTravel = (locationName: string) => {
    handleSendAction(`I travel to ${locationName}`)
    setRightPanelContent(null)
  }

  const handleAgeVerification = (isVerified: boolean) => {
    if (isVerified) {
      localStorage.setItem("dnd_age_verified", "true")
      setNsfwMode(true)
    } else {
      localStorage.removeItem("dnd_age_verified")
      setNsfwMode(false)
    }
    setShowAgeVerification(false)
  }

  const playerSpells = currentPlayer.spells || []

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Level Up Modal */}
      {levelUpReward && (
        <LevelUpModal
          reward={levelUpReward}
          characterName={currentPlayer.character_name || "Hero"}
          characterClass={currentPlayer.character_class || "Adventurer"}
          onClose={() => setLevelUpReward(null)}
        />
      )}

      {/* Age Verification Modal */}
      {showAgeVerification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="text-primary">Age Verification Required</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                You are about to enable 18+ Mature Content Mode.
              </p>
              <p className="text-primary font-medium">Are you 18 years of age or older?</p>
              <div className="flex gap-3">
                <Button onClick={() => handleAgeVerification(true)} className="flex-1">
                  Yes, I am 18+
                </Button>
                <Button onClick={() => handleAgeVerification(false)} variant="outline" className="flex-1">
                  No, Go Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Left Sidebar */}
      <aside className={cn(
        "flex flex-col border-r border-border bg-sidebar transition-all duration-300",
        leftSidebarOpen ? "w-72" : "w-0"
      )}>
        {leftSidebarOpen && (
          <div className="flex flex-col h-full overflow-hidden">
            {/* Sidebar Header */}
            <div className="flex items-center justify-between p-3 border-b border-sidebar-border">
              <h2 className="text-sm font-semibold text-sidebar-foreground">Character</h2>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setLeftSidebarOpen(false)}
                className="h-7 w-7 p-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
            </div>

            {/* Sidebar Content */}
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-3">
                <CharacterPanel player={currentPlayer} />
                
                {/* Quick Tools */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={rightPanelContent === "map" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRightPanelContent(rightPanelContent === "map" ? null : "map")}
                    className="h-auto py-2 flex-col gap-1"
                  >
                    <Map className="w-4 h-4" />
                    <span className="text-[10px]">Map</span>
                  </Button>
                  <Button
                    variant={rightPanelContent === "spellbook" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRightPanelContent(rightPanelContent === "spellbook" ? null : "spellbook")}
                    className="h-auto py-2 flex-col gap-1"
                    disabled={playerSpells.length === 0}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span className="text-[10px]">Spells</span>
                  </Button>
                  <Button
                    variant={rightPanelContent === "dice" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRightPanelContent(rightPanelContent === "dice" ? null : "dice")}
                    className={cn(
                      "h-auto py-2 flex-col gap-1",
                      isWaitingForRoll && "animate-pulse border-destructive"
                    )}
                  >
                    <Dice6 className="w-4 h-4" />
                    <span className="text-[10px]">Dice</span>
                  </Button>
                  <Button
                    variant={rightPanelContent === "inventory" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRightPanelContent(rightPanelContent === "inventory" ? null : "inventory")}
                    className="h-auto py-2 flex-col gap-1"
                  >
                    <Package className="w-4 h-4" />
                    <span className="text-[10px]">Items</span>
                  </Button>
                </div>

                {/* Party Members */}
                {allPlayers.length > 1 && (
                  <PartyPanel players={allPlayers} currentPlayerId={currentPlayer.id} />
                )}

                {/* NSFW Toggle */}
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
                    "w-full",
                    nsfwMode && "bg-destructive/20 border-destructive text-destructive"
                  )}
                >
                  {nsfwMode ? "Mature Mode ON" : "PG-13 Mode"}
                </Button>
              </div>
            </ScrollArea>
          </div>
        )}
      </aside>

      {/* Sidebar Toggle (when closed) */}
      {!leftSidebarOpen && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLeftSidebarOpen(true)}
          className="absolute top-3 left-3 z-10 h-8 w-8 p-0"
        >
          <Menu className="w-4 h-4" />
        </Button>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Combat Panel */}
        {inCombat && enemies.length > 0 && (
          <CombatPanel enemies={enemies} isInCombat={inCombat} className="m-3 mb-0" />
        )}

        {/* Roll Required Banner */}
        {isWaitingForRoll && pendingDiceRoll && (
          <div className="mx-3 mt-3 p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-center animate-pulse">
            <div className="text-destructive font-bold text-lg mb-1">Roll Required!</div>
            <div className="text-muted-foreground text-sm">
              Roll <span className="text-foreground font-mono">{pendingDiceRoll.dice}</span>
              {pendingDiceRoll.modifier !== 0 && (
                <span className="text-primary"> {pendingDiceRoll.modifier > 0 ? "+" : ""}{pendingDiceRoll.modifier}</span>
              )}
              {" "}for <span className="text-foreground">{pendingDiceRoll.purpose}</span>
              {pendingDiceRoll.dc && <span className="text-muted-foreground"> (DC {pendingDiceRoll.dc})</span>}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="mx-3 mt-3 p-3 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
            <span className="text-sm text-destructive">{error}</span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setError(null)}
              className="ml-auto h-6 w-6 p-0"
            >
              <X className="w-3 h-3" />
            </Button>
          </div>
        )}

        {/* Adventure Log */}
        <div className="flex-1 p-3 overflow-hidden">
          <Card className="h-full bg-card/50 border-border">
            <CardHeader className="py-3 px-4 border-b border-border">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="w-5 h-5 text-primary" />
                Adventure Log
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[calc(100%-3.5rem)] p-0">
              {isInitializing ? (
                <div className="flex flex-col justify-center items-center h-full">
                  <div className="relative">
                    <Loader2 className="w-12 h-12 animate-spin text-primary" />
                    <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 text-primary/70" />
                  </div>
                  <p className="mt-4 text-lg font-medium text-foreground">Preparing your adventure...</p>
                  <p className="text-sm text-muted-foreground mt-1">Creating a unique world in Eldoria</p>
                </div>
              ) : (
                <NarrationPanel 
                  events={events} 
                  isLoading={isSending}
                  ref={scrollRef}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="px-3 pb-2">
          <QuickActions 
            onAction={handleSendAction}
            isLoading={isSending || isInitializing}
            inCombat={inCombat}
          />
        </div>

        {/* Action Input */}
        <div className="p-3 pt-2 border-t border-border bg-card/30">
          <div className="flex gap-2">
            <Input
              placeholder={isWaitingForRoll ? "Complete the dice roll first..." : "Describe your action..."}
              value={playerAction}
              onChange={(e) => setPlayerAction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSendAction()
                }
              }}
              disabled={isSending || isInitializing || isWaitingForRoll}
              className="flex-1 bg-input border-border"
            />
            <Button
              onClick={() => handleSendAction()}
              disabled={isSending || isInitializing || isWaitingForRoll || !playerAction.trim()}
              size="icon"
            >
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </main>

      {/* Right Panel */}
      {rightPanelContent && (
        <aside className="w-72 border-l border-border bg-card flex flex-col animate-in slide-in-from-right duration-200">
          <div className="flex items-center justify-between p-3 border-b border-border">
            <div className="flex items-center gap-2">
              {rightPanelContent === "dice" && <Dice6 className="w-4 h-4 text-chart-3" />}
              {rightPanelContent === "map" && <Map className="w-4 h-4 text-chart-5" />}
              {rightPanelContent === "spellbook" && <BookOpen className="w-4 h-4 text-chart-3" />}
              {rightPanelContent === "inventory" && <Package className="w-4 h-4 text-accent" />}
              <span className="font-semibold text-sm">
                {rightPanelContent === "dice" && "Dice Roller"}
                {rightPanelContent === "map" && "World Map"}
                {rightPanelContent === "spellbook" && "Spellbook"}
                {rightPanelContent === "inventory" && "Inventory"}
              </span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setRightPanelContent(null)} className="h-7 w-7 p-0">
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Dice Panel */}
          {rightPanelContent === "dice" && (
            <div className="flex-1 overflow-auto">
              {pendingDiceRoll && (
                <div className="p-3 bg-destructive/10 border-b border-destructive/30">
                  <div className="text-destructive font-bold text-sm mb-1 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Roll Required!
                  </div>
                  <div className="text-foreground text-xs space-y-1">
                    <div>
                      <span className="text-muted-foreground">Roll:</span> {pendingDiceRoll.dice}
                      {pendingDiceRoll.modifier !== 0 && (
                        <span className="text-primary">
                          {pendingDiceRoll.modifier > 0 ? "+" : ""}{pendingDiceRoll.modifier}
                        </span>
                      )}
                    </div>
                    <div><span className="text-muted-foreground">For:</span> {pendingDiceRoll.purpose}</div>
                    {pendingDiceRoll.dc && (
                      <div><span className="text-muted-foreground">DC:</span> {pendingDiceRoll.dc}</div>
                    )}
                  </div>
                </div>
              )}
              <div className="p-3">
                <DiceRoller 
                  sessionId={initialSession.id}
                  playerToken={currentPlayerToken}
                  onRoll={handleDiceRoll}
                />
              </div>
            </div>
          )}

          {/* Map Panel */}
          {rightPanelContent === "map" && (
            <WorldMap
              currentLocation={currentPlayer.location}
              onLocationSelect={handleTravel}
              onClose={() => setRightPanelContent(null)}
            />
          )}

          {/* Spellbook Panel */}
          {rightPanelContent === "spellbook" && playerSpells.length > 0 && (
            <Spellbook
              spells={playerSpells}
              characterClass={currentPlayer.character_class || ""}
              onCastSpell={handleCastSpell}
              onClose={() => setRightPanelContent(null)}
            />
          )}

          {/* Inventory Panel */}
          {rightPanelContent === "inventory" && (
            <div className="p-3">
              <InventoryPanel items={inventory} gold={currentPlayer.gold} />
            </div>
          )}
        </aside>
      )}
    </div>
  )
}

// Helper functions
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
  }

  return reward
}
