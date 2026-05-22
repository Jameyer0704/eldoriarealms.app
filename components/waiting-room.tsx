"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { GameSession, Player } from "@/lib/types"
import { updatePlayerReady, startGame } from "@/app/actions/game-actions"
import { useGameEvents, type PlayerSync } from "@/hooks/useGameEvents"
import { Users, CheckCircle2, Circle, Wifi, WifiOff, Copy, Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface WaitingRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function WaitingRoom({
  session: initialSession,
  currentPlayer,
  allPlayers: initialPlayers,
}: WaitingRoomProps) {
  const router = useRouter()
  const [isReady, setIsReady] = useState(currentPlayer.is_ready)
  const [isStarting, setIsStarting] = useState(false)
  const [isToggling, setIsToggling] = useState(false)
  const [copied, setCopied] = useState(false)

  // Use SSE for real-time updates
  const { isConnected, players: syncedPlayers, sessionStatus, reconnect } = useGameEvents({
    sessionId: initialSession.id,
    playerToken: currentPlayer.player_token || "",
    onSync: (data) => {
      // Check if game started
      if (data.sessionStatus === "playing") {
        router.refresh()
      }
      // Update local ready state if it changed on server
      const me = data.players.find(p => p.id === currentPlayer.id)
      if (me && me.isReady !== isReady && !isToggling) {
        setIsReady(me.isReady)
      }
    },
  })

  // Use synced players if available, otherwise initial
  const players: PlayerSync[] = syncedPlayers.length > 0 
    ? syncedPlayers 
    : initialPlayers.map(p => ({
        id: p.id,
        playerName: p.player_name,
        characterName: p.character_name || undefined,
        characterClass: p.character_class || undefined,
        characterRace: p.character_race || undefined,
        isReady: p.is_ready,
        level: p.level,
        currentHp: p.hit_points,
        maxHp: p.max_hit_points,
      }))

  // Auto-start for single player
  useEffect(() => {
    const autoStartSinglePlayer = async () => {
      if (
        initialSession.max_players === 1 &&
        currentPlayer.is_ready &&
        currentPlayer.character_name &&
        initialSession.status === "waiting"
      ) {
        setIsStarting(true)
        try {
          await startGame(initialSession.id, currentPlayer.player_token || "")
          router.refresh()
        } catch (error) {
          console.error("Auto-start failed:", error)
          setIsStarting(false)
        }
      }
    }
    autoStartSinglePlayer()
  }, [initialSession, currentPlayer, router])

  const handleReadyToggle = async () => {
    const newReadyState = !isReady
    setIsToggling(true)
    setIsReady(newReadyState)
    try {
      await updatePlayerReady(initialSession.id, currentPlayer.player_token || "", newReadyState)
    } catch (error) {
      console.error("Failed to update ready state:", error)
      setIsReady(!newReadyState) // Revert on error
    } finally {
      setIsToggling(false)
    }
  }

  const handleStartGame = async () => {
    setIsStarting(true)
    try {
      await startGame(initialSession.id, currentPlayer.player_token || "")
      router.refresh()
    } catch (error) {
      console.error("Failed to start game:", error)
      setIsStarting(false)
    }
  }

  const handleCopyInviteLink = async () => {
    const inviteUrl = `${window.location.origin}/join/${initialSession.id}?invite=${initialSession.invite_token}`
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const allReady = players.every((p) => p.isReady && p.characterName)
  const canStart = allReady && (players.length >= 2 || initialSession.max_players === 1)

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      <div className="container px-4 py-12 mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex justify-center items-center gap-3 mb-4">
            <Users className="w-10 h-10 text-amber-500" />
            <h1 className="text-4xl font-bold">{initialSession.name}</h1>
          </div>
          <p className="text-stone-400">
            {initialSession.max_players === 1 
              ? "Ready to begin your solo adventure" 
              : "Waiting for all players to be ready"}
          </p>
          
          {/* Connection status */}
          <div className="mt-4 flex justify-center items-center gap-2">
            {isConnected ? (
              <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
                <Wifi className="w-3 h-3 mr-1" />
                Live Updates
              </Badge>
            ) : (
              <Badge 
                variant="outline" 
                className="border-amber-500/50 text-amber-400 cursor-pointer"
                onClick={reconnect}
              >
                <WifiOff className="w-3 h-3 mr-1" />
                Reconnecting...
              </Badge>
            )}
          </div>
        </div>

        <div className="gap-6 grid">
          {/* Players Card */}
          <Card className="border-stone-800 bg-stone-900/50">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Party Members ({players.length}/{initialSession.max_players})</span>
                {initialSession.max_players > 1 && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleCopyInviteLink}
                    className="text-xs"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 mr-1" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 mr-1" />
                        Invite Link
                      </>
                    )}
                  </Button>
                )}
              </CardTitle>
              <CardDescription>All players must create characters and be ready</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {players.map((player) => {
                const isCurrentPlayer = player.id === currentPlayer.id
                const hasCharacter = !!player.characterName
                const playerReady = player.isReady && hasCharacter

                return (
                  <div 
                    key={player.id} 
                    className={cn(
                      "flex justify-between items-center p-4 rounded-lg border transition-colors",
                      isCurrentPlayer 
                        ? "border-amber-500/30 bg-amber-500/5" 
                        : "border-stone-800 bg-stone-900/30",
                      playerReady && "border-emerald-500/30"
                    )}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">
                          {player.characterName || player.playerName}
                        </span>
                        {isCurrentPlayer && (
                          <Badge variant="secondary" className="text-xs">You</Badge>
                        )}
                      </div>
                      {hasCharacter ? (
                        <div className="text-sm text-stone-400">
                          {player.characterRace} {player.characterClass} - Level {player.level}
                        </div>
                      ) : (
                        <div className="text-sm text-amber-500">Creating character...</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {playerReady ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-stone-600" />
                      )}
                      <span className={cn(
                        "text-sm",
                        playerReady ? "text-emerald-400" : "text-stone-500"
                      )}>
                        {playerReady ? "Ready" : hasCharacter ? "Waiting" : "Creating"}
                      </span>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Button 
              variant={isReady ? "secondary" : "default"} 
              onClick={handleReadyToggle} 
              disabled={isToggling || !currentPlayer.character_name}
              className={cn(
                "flex-1",
                isReady && "bg-stone-800 hover:bg-stone-700"
              )}
              size="lg"
            >
              {isToggling ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              {isReady ? "Not Ready" : "Ready"}
            </Button>
            
            {canStart && (
              <Button 
                onClick={handleStartGame} 
                disabled={isStarting} 
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                size="lg"
              >
                {isStarting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Starting...
                  </>
                ) : (
                  "Start Adventure"
                )}
              </Button>
            )}
          </div>

          {/* Status Message */}
          {!canStart && (
            <Card className="border-stone-800 bg-stone-900/30">
              <CardContent className="pt-6">
                <p className="text-sm text-center text-stone-400">
                  {initialSession.max_players === 1 ? (
                    !currentPlayer.character_name 
                      ? "Create your character to begin"
                      : "Mark yourself as ready to start your adventure"
                  ) : players.length < 2 ? (
                    "Share the invite link to bring friends into your party"
                  ) : (
                    "Waiting for all party members to be ready..."
                  )}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
