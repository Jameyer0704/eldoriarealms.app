"use client"

/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useRef } from "react"
import type { GameSession, Player, GameEvent, InventoryItem, Enemy, LevelUpReward } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Progress } from "@/components/ui/progress"
import {
  Heart,
  Shield,
  Sword,
  Sparkles,
  Users,
  MapPin,
  Send,
  Skull,
  TrendingUp,
  AlertCircle,
  Loader2,
  Map,
  BookOpen,
  Dice6,
  Package,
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

interface GameBoardProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

// Quick action buttons
const QUICK_ACTIONS = [
  { label: "Look around", action: "I look around and observe my surroundings carefully" },
  { label: "Search area", action: "I search the area for treasure, items, or hidden things" },
  { label: "Talk to someone", action: "I approach and speak with the nearest person" },
  { label: "Rest", action: "I take a short rest to recover my strength" },
  { label: "Continue forward", action: "I proceed forward cautiously, staying alert" },
]

const COMBAT_ACTIONS = [
  { label: "Attack!", action: "I attack the enemy with my weapon!" },
  { label: "Defend", action: "I take a defensive stance and prepare to block" },
  { label: "Dodge", action: "I attempt to dodge incoming attacks" },
  { label: "Use potion", action: "I drink a healing potion from my inventory" },
  { label: "Flee", action: "I attempt to flee from combat!" },
]

export function GameBoard({
  session: initialSession,
  currentPlayer: initialPlayer,
  allPlayers: initialPlayers,
}: GameBoardProps) {
  const currentPlayerToken = initialPlayer.player_token || ""
  const [currentPlayer, setCurrentPlayer] = useState(initialPlayer)
  const [allPlayers, setAllPlayers] = useState(initialPlayers)
  const [events, setEvents] = useState<GameEvent[]>([])
  const [playerAction, setPlayerAction] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)
  const [showMap, setShowMap] = useState(false)
  const [showSpellbook, setShowSpellbook] = useState(false)
  const [showDice, setShowDice] = useState(false)
  const [showInventory, setShowInventory] = useState(false)
  const [inCombat, setInCombat] = useState(false)
  const [nsfwMode, setNsfwMode] = useState(false)
  const [pendingDiceRoll, setPendingDiceRoll] = useState<{
    dice: string // This is now just the base dice type like "d20"
    modifier: number
    purpose: string
    dc?: number
  } | null>(null)
  const [isWaitingForRoll, setIsWaitingForRoll] = useState(false)
  const [showAgeVerification, setShowAgeVerification] = useState(false) // Declared variable here
  const [enemies, setEnemies] = useState<Enemy[]>([])
  const [levelUpReward, setLevelUpReward] = useState<LevelUpReward | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const initAttempted = useRef(false)
  const eventCursorRef = useRef<string | null>(null)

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

  useEffect(() => {
    if (!isInitializing) {
      const interval = setInterval(loadGameData, 5000)
      return () => clearInterval(interval)
    }
  }, [isInitializing])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [events])

  // Detect combat and extract enemies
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

    // Parse enemies from recent narration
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

  useEffect(() => {
    // Check the last narration for a dice roll request
    const lastNarration = [...events].reverse().find((e) => e.event_type === "narration")
    if (!lastNarration) return

    // Look for the 🎲 ROLL: format in the message
    const rollRequestMatch = lastNarration.message.match(
      /🎲\s*ROLL:\s*(d\d+)([+-]\d+)?\s*for\s*([^(]+)(?:$$DC\s*(\d+)$$)?/i,
    )

    if (rollRequestMatch) {
      const [, baseDice, modifierStr, purposeStr, dcStr] = rollRequestMatch
      const modifier = modifierStr ? Number.parseInt(modifierStr) : 0
      const purpose = purposeStr.trim()
      const dc = dcStr ? Number.parseInt(dcStr) : undefined

      console.log("[v0] Detected roll request:", { baseDice, modifier, purpose, dc })

      // Check if we've already processed this roll
      const rollResultExists = events.some(
        (e) => e.event_type === "dice_roll" && e.message.includes(purpose) && e.created_at > lastNarration.created_at,
      )

      if (!rollResultExists) {
        console.log("[v0] Setting pending dice roll and blocking actions")
        setPendingDiceRoll({ dice: baseDice, modifier, purpose, dc })
        setIsWaitingForRoll(true)
        setShowDice(true) // Auto-open dice panel
      } else {
        console.log("[v0] Roll already completed, clearing block")
        setPendingDiceRoll(null)
        setIsWaitingForRoll(false)
      }
    } else if (isWaitingForRoll && !rollRequestMatch) {
      // No pending roll request in latest narration, clear the block
      console.log("[v0] No roll request found, clearing block")
      setPendingDiceRoll(null)
      setIsWaitingForRoll(false)
    }
  }, [events])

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

  // When a dice roll completes, send it to the AI to continue the story
  const handleDiceRoll = async (dice: string, results: number[], total: number) => {
    console.log("[v0] Dice rolled:", { dice, results, total, pendingDiceRoll })

    if (!pendingDiceRoll) {
      console.log("[v0] No pending roll, ignoring")
      return
    }

    // Verify this is the correct dice type for the pending roll
    if (dice.toLowerCase() !== pendingDiceRoll.dice.toLowerCase()) {
      setError(`⚠️ Wrong dice! You need to roll ${pendingDiceRoll.dice}, not ${dice}`)
      return
    }

    setIsSending(true)
    setError(null)

    try {
      console.log("[v0] Recording dice roll to database")
      const finalTotal = total + pendingDiceRoll.modifier

      // Record the dice roll
      const rollResult = await rollDice(
        initialSession.id,
        currentPlayerToken,
        pendingDiceRoll.dice,
        pendingDiceRoll.modifier,
        pendingDiceRoll.purpose,
        pendingDiceRoll.dc,
      )

      console.log("[v0] Roll result:", rollResult)

      // Send the roll result to the AI to continue the story
      const rollOutcome =
        rollResult.success !== undefined ? (rollResult.success ? "SUCCESS" : "FAILURE") : `${rollResult.total}`

      const rollMessage = `[DICE ROLL RESULT] I rolled ${pendingDiceRoll.dice} and got ${total}${pendingDiceRoll.modifier !== 0 ? ` + ${pendingDiceRoll.modifier} = ${finalTotal}` : ""} for ${pendingDiceRoll.purpose}${rollResult.dc ? ` (DC ${rollResult.dc}): ${rollOutcome}` : ""}. What happens?`

      console.log("[v0] Sending roll result to AI:", rollMessage)

      await sendPlayerAction(initialSession.id, currentPlayerToken, rollMessage, nsfwMode)

      console.log("[v0] Roll processed successfully, clearing pending roll")
      // Clear pending roll and allow player actions again
      setPendingDiceRoll(null)
      setIsWaitingForRoll(false)
      await loadGameData()
    } catch (err) {
      console.error("[v0] Failed to process dice roll:", err)
      setError("Failed to process roll")
    } finally {
      setIsSending(false)
    }
  }

  const handleSendAction = async (actionText?: string) => {
    if (isWaitingForRoll) {
      setError("⚠️ You must complete the dice roll first! The DM is waiting for your roll.")
      setShowDice(true) // Make sure dice panel is visible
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

      const errorMessage = err instanceof Error ? err.message : "Failed to send action"
      setError(errorMessage)
      console.error("Failed to send action:", err)
    } finally {
      setIsSending(false)
    }
  }

  const handleCastSpell = (spell: string) => {
    handleSendAction(`I cast ${spell}!`)
    setShowSpellbook(false)
  }

  const handleTravel = (locationName: string) => {
    handleSendAction(`I travel to ${locationName}`)
    setShowMap(false)
  }

  const getEventIcon = (type: string) => {
    switch (type) {
      case "combat":
        return <Skull className="w-4 h-4 text-red-500" />
      case "narration":
        return <Sparkles className="w-4 h-4 text-amber-500" />
      case "player_action":
        return <ChevronRight className="w-4 h-4 text-blue-400" />
      case "system":
        return <AlertCircle className="w-4 h-4 text-emerald-500" />
      default:
        return <MapPin className="w-4 h-4 text-stone-500" />
    }
  }

  // Parse and format DM messages into readable sections
  const formatMessage = (message: string, eventType: string) => {
    if (eventType === "player_action") {
      return <p className="text-blue-200 font-medium">{message}</p>
    }

    if (eventType === "system") {
      return <p className="text-emerald-300 font-medium">{message}</p>
    }

    // Split narration into paragraphs and sections
    const sections = message.split(/\n\n+/)

    return (
      <div className="space-y-3">
        {sections.map((section, idx) => {
          // Check if this is an options section
          if (section.includes("What do you do") || section.match(/^\d\./m) || section.includes("**What")) {
            const lines = section.split("\n")
            return (
              <div key={idx} className="mt-4 p-3 rounded-lg bg-stone-800/50 border border-amber-500/20">
                <div className="text-amber-200 font-medium text-sm mb-2">{lines[0].replace(/\*\*/g, "")}</div>
                <div className="space-y-1">
                  {lines
                    .slice(1)
                    .filter((l) => l.trim())
                    .map((line, i) => (
                      <div key={i} className="text-stone-300 text-sm pl-2 border-l-2 border-amber-500/30">
                        {line.replace(/^\d+\.\s*/, "• ").replace(/\*\*/g, "")}
                      </div>
                    ))}
                </div>
              </div>
            )
          }

          // Check for mechanical info (dice, damage, XP, gold)
          if (section.match(/\d+d\d+|damage|XP|gold|hit point|AC|roll/i)) {
            return (
              <div
                key={idx}
                className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm font-mono"
              >
                {section.replace(/\*\*/g, "")}
              </div>
            )
          }

          // Regular narrative paragraph
          return (
            <p key={idx} className="text-stone-200 leading-relaxed">
              {section.replace(/\*\*/g, "")}
            </p>
          )
        })}
      </div>
    )
  }

  // Extract options from the last narration for quick buttons
  const extractOptions = (events: GameEvent[]) => {
    const lastNarration = [...events].reverse().find((e) => e.event_type === "narration")
    if (!lastNarration) return []

    const optionMatches = lastNarration.message.match(/\d+\.\s*([^\n]+)/g)
    if (!optionMatches) return []

    return optionMatches.slice(0, 4).map((opt) => ({
      label: opt
        .replace(/^\d+\.\s*/, "")
        .replace(/\*\*/g, "")
        .slice(0, 30),
      action: opt.replace(/^\d+\.\s*/, "").replace(/\*\*/g, ""),
    }))
  }

  const extractEnemiesFromMessage = (message: string): Enemy[] => {
    const enemies: Enemy[] = []

    // Look for patterns like "Goblin (AC 12, HP 8/10)"
    const enemyPattern = /([A-Z][a-zA-Z\s]+)\s*$$AC\s*(\d+),?\s*HP\s*(\d+)\/(\d+)$$/gi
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

  const generateLevelUpReward = (level: number, characterClass: string): LevelUpReward => {
    const reward: LevelUpReward = {
      level,
      hp_gain: Math.floor(Math.random() * 10) + 1 + Math.floor((currentPlayer.constitution - 10) / 2),
      new_abilities: [],
      new_spells: [],
      stat_increases: {},
      features: [],
    }

    // Ability Score Increase at levels 4, 8, 12, 16, 19
    if ([4, 8, 12, 16, 19].includes(level)) {
      reward.features.push(
        "Ability Score Improvement: Choose two ability scores to increase by 1, or one ability score to increase by 2.",
      )
    }

    // Class-specific features
    switch (characterClass) {
      case "Fighter":
        if (level === 2)
          reward.new_abilities.push("Action Surge: Once per rest, take an additional action on your turn")
        if (level === 3)
          reward.features.push("Choose your Martial Archetype (Champion, Battle Master, or Eldritch Knight)")
        if (level === 5) reward.new_abilities.push("Extra Attack: Attack twice when you take the Attack action")
        if (level === 9) reward.new_abilities.push("Indomitable: Reroll a failed saving throw once per long rest")
        break
      case "Wizard":
        if (level === 2) {
          reward.features.push("Choose your Arcane Tradition (Evocation, Abjuration, etc.)")
          reward.new_spells.push("2 new wizard spells of your choice")
        }
        if (level === 3) reward.new_spells.push("2 new 2nd-level wizard spells")
        if (level === 5) reward.new_spells.push("2 new 3rd-level wizard spells")
        if (level === 6) reward.new_abilities.push("Arcane Tradition feature")
        break
      case "Rogue":
        if (level === 2) reward.new_abilities.push("Cunning Action: Dash, Disengage, or Hide as a bonus action")
        if (level === 3) reward.features.push("Choose your Roguish Archetype (Thief, Assassin, Arcane Trickster)")
        if (level === 5) reward.new_abilities.push("Uncanny Dodge: Use your reaction to halve damage from an attack")
        if (level === 7) reward.new_abilities.push("Evasion: Take no damage on successful Dex saves")
        break
      case "Cleric":
        if (level === 2) {
          reward.features.push("Channel Divinity: Turn Undead")
          reward.new_spells.push("1 new 1st-level cleric spell")
        }
        if (level === 5)
          reward.new_abilities.push("Destroy Undead: Turn Undead now destroys creatures of CR 1/2 or lower")
        if (level === 6) reward.features.push("Channel Divinity (2/rest)")
        break
      case "Paladin":
        if (level === 2) {
          reward.new_abilities.push("Divine Smite: Expend spell slots to deal radiant damage")
          reward.new_spells.push("Gain spellcasting ability")
        }
        if (level === 3) reward.features.push("Choose your Sacred Oath (Devotion, Ancients, Vengeance)")
        if (level === 5) reward.new_abilities.push("Extra Attack: Attack twice when you take the Attack action")
        break
      case "Warlock":
        if (level === 2) {
          reward.new_abilities.push("Eldritch Invocations: Choose 2 invocations")
          reward.new_spells.push("1 new warlock spell")
        }
        if (level === 3) {
          reward.features.push("Choose your Otherworldly Patron Pact Boon (Pact of the Chain, Blade, or Tome)")
          reward.new_spells.push("1 new 2nd-level warlock spell")
        }
        if (level === 5) reward.new_spells.push("1 new 3rd-level warlock spell")
        break
    }

    return reward
  }

  const dynamicOptions = extractOptions(events)
  const hpPercentage = (currentPlayer.hit_points / currentPlayer.max_hit_points) * 100
  const xpToNextLevel = currentPlayer.level * 1000
  const xpProgress = (currentPlayer.experience_points / xpToNextLevel) * 100
  const playerSpells = currentPlayer.spells || []

  return (
    <div className="flex h-screen bg-stone-950">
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
          <Card className="w-full max-w-md bg-stone-900 border-stone-700">
            <CardHeader>
              <CardTitle className="text-amber-100">Age Verification Required</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-stone-300">
                You are about to enable 18+ Mature Content Mode. This will include adult themes, romance, mature
                language, and graphic content.
              </p>
              <p className="text-amber-400 font-medium">Are you 18 years of age or older?</p>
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

      {/* Left Sidebar - Character Info */}
      <div className="flex flex-col gap-3 p-3 w-72 border-r border-stone-800 bg-stone-900/50 overflow-y-auto">
        <Card className="bg-stone-900 border-stone-800">
          <CardHeader className="pb-2 pt-3 px-3">
            <CardTitle className="text-base text-amber-100">{currentPlayer.character_name}</CardTitle>
            <div className="text-xs text-stone-400">
              Level {currentPlayer.level} {currentPlayer.character_race} {currentPlayer.character_class}
            </div>
            {currentPlayer.background && (
              <div className="text-xs text-stone-500">
                {currentPlayer.background} • {currentPlayer.alignment}
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-3 px-3 pb-3">
            {/* HP Bar */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-1">
                  <Heart className="w-3 h-3 text-red-500" />
                  <span className="text-stone-300">HP</span>
                </div>
                <span
                  className={`font-medium ${hpPercentage < 25 ? "text-red-400" : hpPercentage < 50 ? "text-amber-400" : "text-stone-300"}`}
                >
                  {currentPlayer.hit_points}/{currentPlayer.max_hit_points}
                </span>
              </div>
              <Progress
                value={hpPercentage}
                className={`h-2 ${hpPercentage < 25 ? "[&>div]:bg-red-500" : hpPercentage < 50 ? "[&>div]:bg-amber-500" : ""}`}
              />
            </div>

            {/* XP Bar */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3 text-blue-500" />
                  <span className="text-stone-300">XP</span>
                </div>
                <span className="text-stone-400">
                  {currentPlayer.experience_points}/{xpToNextLevel}
                </span>
              </div>
              <div className="h-2 w-full bg-stone-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-500 rounded-full"
                  style={{ width: `${Math.min(xpProgress, 100)}%` }}
                />
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1.5 p-1.5 rounded bg-stone-800">
                <Shield className="w-3 h-3 text-stone-400" />
                <span className="text-stone-300">AC: {currentPlayer.armor_class}</span>
              </div>
              <div className="flex items-center gap-1.5 p-1.5 rounded bg-stone-800">
                <Sword className="w-3 h-3 text-amber-500" />
                <span className="text-stone-300">{currentPlayer.gold}g</span>
              </div>
            </div>

            {/* Ability Scores */}
            <div className="grid grid-cols-3 gap-1 text-center text-xs">
              {[
                { label: "STR", value: currentPlayer.strength },
                { label: "DEX", value: currentPlayer.dexterity },
                { label: "CON", value: currentPlayer.constitution },
                { label: "INT", value: currentPlayer.intelligence },
                { label: "WIS", value: currentPlayer.wisdom },
                { label: "CHA", value: currentPlayer.charisma },
              ].map((stat) => (
                <div key={stat.label} className="p-1 rounded bg-stone-800">
                  <div className="text-stone-500 text-[10px]">{stat.label}</div>
                  <div className="font-semibold text-stone-200">{stat.value}</div>
                  <div className="text-[9px] text-stone-500">
                    {Math.floor((stat.value - 10) / 2) >= 0 ? "+" : ""}
                    {Math.floor((stat.value - 10) / 2)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card className="bg-stone-900 border-stone-800">
          <CardContent className="flex items-center gap-2 p-3">
            <MapPin className="w-4 h-4 text-amber-500" />
            <span className="text-sm text-stone-300">{currentPlayer.location || "Rivervale"}</span>
          </CardContent>
        </Card>

        {/* Quick Tools */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowMap(!showMap)
              setShowSpellbook(false)
              setShowDice(false)
              setShowInventory(false)
            }}
            className={`h-auto py-2 flex-col gap-1 ${showMap ? "bg-amber-500/20 border-amber-500 text-amber-200" : "bg-stone-800 border-stone-700 text-stone-300"}`}
          >
            <Map className="w-4 h-4" />
            <span className="text-[10px]">World Map</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowSpellbook(!showSpellbook)
              setShowMap(false)
              setShowDice(false)
              setShowInventory(false)
            }}
            className={`h-auto py-2 flex-col gap-1 ${showSpellbook ? "bg-purple-500/20 border-purple-500 text-purple-200" : "bg-stone-800 border-stone-700 text-stone-300"}`}
            disabled={playerSpells.length === 0}
          >
            <BookOpen className="w-4 h-4" />
            <span className="text-[10px]">Spellbook</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowDice(!showDice)
              setShowMap(false)
              setShowSpellbook(false)
              setShowInventory(false)
            }}
            className={`h-auto py-2 flex-col gap-1 ${showDice ? "bg-blue-500/20 border-blue-500 text-blue-200" : "bg-stone-800 border-stone-700 text-stone-300"}`}
          >
            <Dice6 className="w-4 h-4" />
            <span className="text-[10px]">Dice</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowInventory(!showInventory)
              setShowMap(false)
              setShowSpellbook(false)
              setShowDice(false)
            }}
            className={`h-auto py-2 flex-col gap-1 ${showInventory ? "bg-emerald-500/20 border-emerald-500 text-emerald-200" : "bg-stone-800 border-stone-700 text-stone-300"}`}
          >
            <Package className="w-4 h-4" />
            <span className="text-[10px]">Inventory</span>
          </Button>
        </div>

        <div className="mt-2">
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
            className={`w-full ${nsfwMode ? "bg-red-500/20 border-red-500 text-red-200" : "bg-stone-800 border-stone-700 text-stone-400"}`}
          >
            {nsfwMode ? "🔞 Mature Mode ON" : "PG-13 Mode"}
          </Button>
        </div>

        {showDice && (
          <Card className="bg-stone-900 border-stone-800 animate-in fade-in slide-in-from-left">
            <CardContent className="p-3">
              {pendingDiceRoll && (
                <div className="mb-3 p-2 rounded bg-amber-500/10 border border-amber-500/30">
                  <div className="text-xs font-medium text-amber-200 mb-1">🎲 Roll Requested:</div>
                  <div className="text-sm text-stone-300">
                    {pendingDiceRoll.dice}
                    {pendingDiceRoll.modifier ? ` + ${pendingDiceRoll.modifier}` : ""} for {pendingDiceRoll.purpose}
                    {pendingDiceRoll.dc && ` (DC ${pendingDiceRoll.dc})`}
                  </div>
                </div>
              )}
              <DiceRoller onRoll={handleDiceRoll} />
            </CardContent>
          </Card>
        )}

        {/* Inline Inventory */}
        {showInventory && (
          <Card className="bg-stone-900 border-stone-800 animate-in fade-in slide-in-from-left">
            <CardHeader className="pb-2 pt-3 px-3">
              <CardTitle className="text-sm text-stone-300 flex items-center gap-2">
                <Package className="w-4 h-4" />
                Inventory
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              {inventory.length === 0 ? (
                <p className="text-xs text-stone-500">No items yet</p>
              ) : (
                <div className="space-y-1">
                  {inventory.map((item) => (
                    <div key={item.id} className="flex justify-between items-center p-2 rounded text-xs bg-stone-800">
                      <span className="text-stone-300">{item.item_name}</span>
                      <Badge variant="outline" className="text-[10px]">
                        x{item.quantity}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Party Members */}
        <Card className="flex-1 bg-stone-900 border-stone-800">
          <CardHeader className="pb-2 pt-3 px-3">
            <CardTitle className="text-sm text-stone-300 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Party
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 px-3 pb-3">
            {allPlayers.map((player) => (
              <div key={player.id} className="flex justify-between items-center p-2 rounded text-xs bg-stone-800">
                <div>
                  <span className="text-stone-300 block">{player.character_name}</span>
                  <span className="text-[10px] text-stone-500">{player.character_class}</span>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className="text-[10px] border-stone-600">
                    L{player.level}
                  </Badge>
                  <div className="text-[10px] text-stone-500 mt-0.5">
                    {player.hit_points}/{player.max_hit_points} HP
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Error/Death Message */}
        {error && (
          <div className="bg-red-900/50 border-b border-red-700 p-3 text-red-100 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        {isWaitingForRoll && pendingDiceRoll && (
          <div className="bg-amber-600 border-b-4 border-amber-400 p-4 text-center">
            <div className="text-white font-bold text-lg mb-1">🎲ROLL REQUIRED! 🎲</div>
            <div className="text-amber-100 text-sm">
              The Dungeon Master requires: <strong>{pendingDiceRoll.purpose}</strong>
            </div>
            <div className="text-amber-200 text-xs mt-1">
              Roll {pendingDiceRoll.dice}
              {pendingDiceRoll.modifier ? ` + ${pendingDiceRoll.modifier}` : ""}
              {pendingDiceRoll.dc ? ` (DC ${pendingDiceRoll.dc})` : ""}
            </div>
            <div className="text-white text-xs mt-2 animate-pulse">⬇️ Click the dice in the sidebar to roll ⬇️</div>
          </div>
        )}

        {/* Adventure Log */}
        <div className="flex-1 p-4 overflow-hidden">
          <Card className="h-full bg-stone-900/50 border-stone-800">
            <CardHeader className="pb-2 border-b border-stone-800">
              <CardTitle className="flex items-center gap-2 text-amber-100">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Adventure Log
                {inCombat && enemies.length > 0 && (
                  <div className="ml-auto flex gap-2">
                    {enemies.map((enemy, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 px-3 py-1 rounded-lg bg-red-900/30 border border-red-500/30"
                      >
                        <Skull className="w-4 h-4 text-red-400" />
                        <div className="text-xs">
                          <div className="text-red-200 font-medium">{enemy.name}</div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <div className="w-20 h-1.5 bg-stone-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-red-500 transition-all duration-300"
                                style={{ width: `${(enemy.current_hp / enemy.max_hp) * 100}%` }}
                              />
                            </div>
                            <span className="text-red-300 text-[10px]">
                              {enemy.current_hp}/{enemy.max_hp}
                            </span>
                          </div>
                          <div className="text-[10px] text-stone-500">AC {enemy.armor_class}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[calc(100%-4rem)] p-0">
              <ScrollArea className="h-full" ref={scrollRef}>
                <div className="space-y-4 p-4">
                  {isInitializing ? (
                    <div className="flex flex-col justify-center items-center py-12 text-center">
                      <div className="relative">
                        <Loader2 className="mx-auto mb-4 w-16 h-16 animate-spin text-amber-500" />
                        <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-amber-300" />
                      </div>
                      <p className="font-medium text-amber-100 text-lg">
                        The Dungeon Master is preparing your adventure...
                      </p>
                      <p className="text-sm text-stone-400 mt-2">Creating a unique world in Eldoria</p>
                    </div>
                  ) : events.length === 0 ? (
                    <div className="flex flex-col justify-center items-center py-12 text-center">
                      <AlertCircle className="mx-auto mb-4 w-12 h-12 opacity-50 text-stone-500" />
                      <p className="font-medium text-stone-300">No events yet</p>
                      <p className="text-sm text-stone-500">Type an action below to begin your adventure</p>
                    </div>
                  ) : (
                    events.map((event) => (
                      <div
                        key={event.id}
                        className={`rounded-lg overflow-hidden ${
                          event.event_type === "narration"
                            ? "bg-stone-800/30 border border-stone-700"
                            : event.event_type === "combat"
                              ? "bg-red-500/5 border border-red-500/20"
                              : event.event_type === "player_action"
                                ? "bg-blue-500/10 border border-blue-500/20"
                                : event.event_type === "system"
                                  ? "bg-emerald-500/10 border border-emerald-500/20"
                                  : "bg-stone-800/50 border border-stone-700"
                        }`}
                      >
                        <div className="flex gap-3 p-4">
                          <div className="mt-1 flex-shrink-0">{getEventIcon(event.event_type)}</div>
                          <div className="flex-1 min-w-0">
                            {formatMessage(event.message, event.event_type)}
                            <div className="text-xs text-stone-500 mt-2">
                              {new Date(event.created_at).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}

                  {isSending && (
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-amber-500/5 border border-amber-500/20 animate-pulse">
                      <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
                      <span className="text-amber-200">The Dungeon Master is weaving your story...</span>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="px-4 pb-2">
          <div className="flex flex-wrap gap-2">
            {/* Dynamic options from last DM response */}
            {dynamicOptions.length > 0 &&
              dynamicOptions.map((opt, i) => (
                <Button
                  key={`dynamic-${i}`}
                  variant="outline"
                  size="sm"
                  onClick={() => handleSendAction(opt.action)}
                  disabled={isSending || isWaitingForRoll}
                  className="bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20 hover:border-amber-500/50 text-amber-200"
                >
                  {opt.label}...
                </Button>
              ))}

            {/* Standard actions */}
            {(inCombat ? COMBAT_ACTIONS : dynamicOptions.length > 0 ? dynamicOptions : QUICK_ACTIONS).map((qa) => (
              <Button
                key={qa.label}
                variant="outline"
                size="sm"
                onClick={() => handleSendAction(qa.action)}
                disabled={isSending || isInitializing || isWaitingForRoll}
                className="bg-stone-800 border-stone-700 hover:bg-stone-700 hover:border-stone-600 text-stone-300"
              >
                {qa.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Action Input */}
        <div className="p-4 pt-2 border-t border-stone-800 bg-stone-900/50">
          {error && (
            <div className="flex items-center gap-2 mb-3 p-3 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}
          <div className="flex gap-2">
            <Input
              placeholder={isWaitingForRoll ? "🎲 Complete the dice roll first..." : "Describe your action..."}
              value={playerAction}
              onChange={(e) => setPlayerAction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSendAction()
                }
              }}
              disabled={isSending || isInitializing || isWaitingForRoll}
              className="flex-1 bg-stone-800 border-stone-700 text-stone-100 placeholder:text-stone-500 focus:border-amber-500/50"
            />
            <Button
              onClick={() => handleSendAction()}
              disabled={isSending || isInitializing || isWaitingForRoll}
              size="icon"
            >
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Right Sidebar - Dynamic Panel */}
      {(showMap || showSpellbook || showDice) && (
        <div className="w-64 border-l border-stone-800 bg-stone-900 flex flex-col">
          <div className="p-3 border-b border-stone-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {showDice && <Dice6 className="w-4 h-4 text-amber-500" />}
              {showMap && <Map className="w-4 h-4 text-blue-500" />}
              {showSpellbook && <BookOpen className="w-4 h-4 text-purple-500" />}
              <span className="font-semibold text-sm">
                {showDice && "Dice Roller"}
                {showMap && "World Map"}
                {showSpellbook && "Spellbook"}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (showDice) setShowDice(false)
                if (showMap) setShowMap(false)
                if (showSpellbook) setShowSpellbook(false)
              }}
            >
              ✕
            </Button>
          </div>

          {/* Dice Roll Panel - Prominent when roll is required */}
          {showDice && (
            <>
              {pendingDiceRoll && (
                <div className="p-3 bg-red-900/20 border-b border-red-500/30">
                  <div className="text-red-300 font-bold text-sm mb-1 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Roll Required!
                  </div>
                  <div className="text-stone-300 text-xs space-y-1">
                    <div>
                      <span className="font-semibold">Roll:</span> {pendingDiceRoll.dice}
                      {pendingDiceRoll.modifier !== 0 && (
                        <span className="text-amber-300">
                          {pendingDiceRoll.modifier > 0 ? "+" : ""}
                          {pendingDiceRoll.modifier}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="font-semibold">For:</span> {pendingDiceRoll.purpose}
                    </div>
                    {pendingDiceRoll.dc && (
                      <div>
                        <span className="font-semibold">DC:</span> {pendingDiceRoll.dc}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <ScrollArea className="flex-1 p-3">
                <DiceRoller onRoll={handleDiceRoll} />
              </ScrollArea>
            </>
          )}

          {showMap && (
            <WorldMap
              currentLocation={currentPlayer.location}
              onLocationSelect={handleTravel}
              onClose={() => setShowMap(false)}
            />
          )}
          {showSpellbook && playerSpells.length > 0 && (
            <Spellbook
              spells={playerSpells}
              characterClass={currentPlayer.character_class || ""}
              onCastSpell={handleCastSpell}
              onClose={() => setShowSpellbook(false)}
            />
          )}
        </div>
      )}
    </div>
  )
}
