"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createGameSession, getGameSessions, joinGameSession } from "@/app/actions/game-actions"
import type { GameSession } from "@/lib/types"
import { Users, Swords, User, Sparkles } from "lucide-react"

interface GameLobbyProps {
  initialSessions: GameSession[]
}

export function GameLobby({ initialSessions }: GameLobbyProps) {
  const router = useRouter()
  const [sessions, setSessions] = useState<GameSession[]>(initialSessions)
  const [newGameName, setNewGameName] = useState("")
  const [playerName, setPlayerName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null)

  const handleSinglePlayer = async () => {
    if (!playerName.trim()) return

    setIsCreating(true)
    try {
      const session = await createGameSession("Solo Adventure", true)
      const player = await joinGameSession(session.id, playerName)
      router.push(`/game/${session.id}?playerId=${player.id}`)
    } catch (error) {
      console.error("Failed to create single player game:", error)
      setIsCreating(false)
    }
  }

  const handleCreateGame = async () => {
    if (!newGameName.trim() || !playerName.trim()) return

    setIsCreating(true)
    try {
      const session = await createGameSession(newGameName)
      const player = await joinGameSession(session.id, playerName)
      router.push(`/game/${session.id}?playerId=${player.id}`)
    } catch (error) {
      console.error("Failed to create game:", error)
      setIsCreating(false)
    }
  }

  const handleJoinGame = async (sessionId: string) => {
    if (!playerName.trim()) {
      alert("Please enter your name")
      return
    }

    setJoiningSessionId(sessionId)
    try {
      const player = await joinGameSession(sessionId, playerName)
      router.push(`/game/${sessionId}?playerId=${player.id}`)
    } catch (error) {
      console.error("Failed to join game:", error)
      alert(error instanceof Error ? error.message : "Failed to join game")
      setJoiningSessionId(null)
    }
  }

  const handleRefresh = async () => {
    const updatedSessions = await getGameSessions()
    setSessions(updatedSessions)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950">
      {/* Hero Section */}
      <div className="relative w-full py-16 overflow-hidden">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-950/40 via-orange-950/30 to-red-950/40" />

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="absolute w-[800px] h-[600px] bg-gradient-to-r from-amber-500/20 to-orange-500/20 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute w-[600px] h-[400px] bg-gradient-to-br from-orange-600/15 to-red-500/15 blur-[100px] rounded-full" />
          <div className="absolute w-[400px] h-[300px] bg-yellow-500/10 blur-[80px] rounded-full animate-pulse [animation-delay:1s]" />
        </div>

        <div className="relative w-full max-w-4xl mx-auto px-8">
          <div className="relative aspect-[3/4] w-full max-w-lg mx-auto">
            {/* Layered glow effects behind image */}
            <div className="absolute -inset-4 bg-gradient-radial from-amber-500/30 via-orange-500/20 to-transparent blur-2xl rounded-3xl" />
            <div className="absolute -inset-8 bg-gradient-conic from-amber-500/10 via-orange-500/10 to-red-500/10 blur-3xl rounded-full animate-spin-slow" />

            <div className="relative rounded-2xl overflow-hidden border-2 border-amber-500/30 shadow-[0_0_60px_rgba(251,191,36,0.4)]">
              <img
                src="/images/dungeons-20-26-20daggers-20in-20action.png"
                alt="Dungeons & Daggers"
                className="w-full h-full object-cover"
              />
              {/* Overlay gradient for depth */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Title with enhanced styling */}
        <div className="relative z-10 flex flex-col items-center mt-12 px-4">
          <div className="flex items-center gap-4 mb-3">
            <Sparkles className="w-10 h-10 text-amber-400 animate-pulse drop-shadow-[0_0_15px_rgba(251,191,36,1)]" />
            <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(251,191,36,0.6)] [text-shadow:_0_2px_10px_rgb(0,0,0,0.8)]">
              Dungeons & Daggers
            </h1>
            <Sparkles className="w-10 h-10 text-amber-400 animate-pulse [animation-delay:0.5s] drop-shadow-[0_0_15px_rgba(251,191,36,1)]" />
          </div>
          <p className="text-xl md:text-2xl text-amber-100 text-center max-w-3xl font-medium tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
            A Text-Based Singleplayer & Multiplayer AI D&D Experience
          </p>
          {/* Decorative elements */}
          <div className="flex gap-2 mt-6">
            <div className="w-20 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent rounded-full" />
            <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
            <div className="w-20 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent rounded-full" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container px-4 py-12 mx-auto max-w-6xl relative z-10">
        {/* Single Player Card */}
        <Card className="mb-8 border-amber-500/30 bg-card/95 backdrop-blur">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-6 h-6 text-amber-500" />
              <CardTitle className="text-2xl">Begin Your Quest</CardTitle>
            </div>
            <CardDescription>Enter your name and embark on a solo adventure</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="solo-player-name">Adventurer Name</Label>
              <Input
                id="solo-player-name"
                placeholder="Enter your name..."
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                disabled={isCreating}
                className="bg-background/50"
              />
            </div>
            <Button
              className="w-full bg-amber-600 hover:bg-amber-700 text-white"
              size="lg"
              onClick={handleSinglePlayer}
              disabled={isCreating || !playerName.trim()}
            >
              {isCreating ? "Creating Adventure..." : "Play Now"}
            </Button>
          </CardContent>
        </Card>

        <div className="gap-8 grid lg:grid-cols-2">
          {/* Create Multiplayer */}
          <Card className="border-primary/20 bg-card/95 backdrop-blur">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Swords className="w-6 h-6 text-primary" />
                <CardTitle className="text-2xl">Create Multiplayer Game</CardTitle>
              </div>
              <CardDescription>Start a party and invite friends</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="player-name">Your Name</Label>
                <Input
                  id="player-name"
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  disabled={isCreating}
                  className="bg-background/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="game-name">Game Name</Label>
                <Input
                  id="game-name"
                  placeholder="Epic Quest"
                  value={newGameName}
                  onChange={(e) => setNewGameName(e.target.value)}
                  disabled={isCreating}
                  className="bg-background/50"
                />
              </div>
              <Button
                className="w-full"
                size="lg"
                onClick={handleCreateGame}
                disabled={isCreating || !newGameName.trim() || !playerName.trim()}
              >
                {isCreating ? "Creating..." : "Create Game"}
              </Button>
            </CardContent>
          </Card>

          {/* Join Game */}
          <Card className="bg-card/95 backdrop-blur">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-2xl flex items-center gap-2">
                    <Users className="w-6 h-6" />
                    Available Games
                  </CardTitle>
                  <CardDescription>Join an ongoing adventure</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={handleRefresh}>
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!playerName.trim() && (
                <div className="p-4 mb-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Enter your name above to join a game</p>
                </div>
              )}
              <div className="space-y-3">
                {sessions.length === 0 ? (
                  <div className="py-12 text-center">
                    <Users className="mx-auto mb-3 w-12 h-12 text-muted-foreground/50" />
                    <p className="text-muted-foreground">No games available</p>
                    <p className="text-sm text-muted-foreground">Create a new game to start playing</p>
                  </div>
                ) : (
                  sessions.map((session) => (
                    <Card key={session.id} className="hover:border-primary/50 transition-colors">
                      <CardContent className="flex justify-between items-center p-4">
                        <div>
                          <h3 className="font-semibold">{session.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {session.status === "waiting" ? "Waiting for players" : "In progress"}
                          </p>
                        </div>
                        <Button
                          onClick={() => handleJoinGame(session.id)}
                          disabled={
                            !playerName.trim() || joiningSessionId === session.id || session.status !== "waiting"
                          }
                          size="sm"
                        >
                          {joiningSessionId === session.id ? "Joining..." : "Join"}
                        </Button>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
