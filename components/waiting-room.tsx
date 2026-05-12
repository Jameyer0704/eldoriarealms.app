"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import type { GameSession, Player } from "@/lib/types"
import { updatePlayerReady, startGame, getSessionPlayers, getGameSession } from "@/app/actions/game-actions"
import { Users, CheckCircle2, Circle } from "lucide-react"

interface WaitingRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function WaitingRoom({
  session: initialSession,
  currentPlayer: initialPlayer,
  allPlayers: initialPlayers,
}: WaitingRoomProps) {
  const [isReady, setIsReady] = useState(initialPlayer.is_ready)
  const [players, setPlayers] = useState(initialPlayers)
  const [session, setSession] = useState(initialSession)
  const [isStarting, setIsStarting] = useState(false)

  useEffect(() => {
    const autoStartSinglePlayer = async () => {
      if (
        session.max_players === 1 &&
        initialPlayer.is_ready &&
        initialPlayer.character_name &&
        session.status === "waiting"
      ) {
        console.log("[v0] Auto-starting single player game")
        setIsStarting(true)
        await startGame(session.id, initialPlayer.player_token || "")
        window.location.reload()
      }
    }
    autoStartSinglePlayer()
  }, [session, initialPlayer])

  useEffect(() => {
    const interval = setInterval(async () => {
      console.log("[v0] Polling for game updates")
      const updatedPlayers = await getSessionPlayers(session.id)
      const updatedSession = await getGameSession(session.id)
      setPlayers(updatedPlayers)
      if (updatedSession) {
        setSession(updatedSession)
        if (updatedSession.status === "playing") {
          console.log("[v0] Game started, reloading")
          window.location.reload()
        }
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [session.id])

  const handleReadyToggle = async () => {
    const newReadyState = !isReady
    setIsReady(newReadyState)
    await updatePlayerReady(session.id, initialPlayer.player_token || "", newReadyState)
  }

  const handleStartGame = async () => {
    setIsStarting(true)
    await startGame(session.id, initialPlayer.player_token || "")
  }

  const allReady = players.every((p) => p.is_ready && p.character_name)
  const canStart = allReady && (players.length >= 2 || session.max_players === 1)

  return (
    <div className="container px-4 py-12 mx-auto max-w-4xl">
      <div className="mb-8 text-center">
        <div className="flex justify-center items-center gap-3 mb-4">
          <Users className="w-10 h-10 text-primary" />
          <h1 className="text-4xl font-bold">{session.name}</h1>
        </div>
        <p className="text-muted-foreground">
          {session.max_players === 1 ? "Ready to begin your solo adventure" : "Waiting for all players to be ready"}
        </p>
      </div>

      <div className="gap-6 grid">
        <Card>
          <CardHeader>
            <CardTitle>
              Party Members ({players.length}/{session.max_players})
            </CardTitle>
            <CardDescription>All players must be ready to begin the adventure</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {players.map((player) => (
              <div key={player.id} className="flex justify-between items-center p-4 rounded-lg border">
                <div>
                  <div className="font-semibold">{player.character_name || player.player_name}</div>
                  {player.character_name && (
                    <div className="text-sm text-muted-foreground">
                      {player.character_race} {player.character_class} - Level {player.level}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {player.is_ready && player.character_name ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-muted-foreground" />
                  )}
                  <span className="text-sm">{player.is_ready && player.character_name ? "Ready" : "Not Ready"}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Button variant={isReady ? "secondary" : "default"} onClick={handleReadyToggle} className="flex-1" size="lg">
            {isReady ? "Not Ready" : "Ready"}
          </Button>
          {canStart && (
            <Button onClick={handleStartGame} disabled={isStarting} className="flex-1" size="lg">
              {isStarting ? "Starting..." : "Start Adventure"}
            </Button>
          )}
        </div>

        {!canStart && (
          <Card className="bg-muted">
            <CardContent className="pt-6">
              <p className="text-sm text-center text-muted-foreground">
                {session.max_players === 1
                  ? "Create your character and mark yourself as ready to begin"
                  : players.length < 2
                    ? "Waiting for more players to join..."
                    : "Waiting for all players to be ready..."}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
