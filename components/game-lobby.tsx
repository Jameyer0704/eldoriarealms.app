"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createGameSession, getGameSessions, joinGameSession } from "@/app/actions/game-actions"
import type { GameSession } from "@/lib/types"
import { Users, Swords, User, Sparkles, History, X } from "lucide-react"
import { getAllStoredSessions, clearSession, type StoredSession } from "@/lib/storage"

interface GameLobbyProps {
  initialSessions: GameSession[]
}

export function GameLobby({ initialSessions }: GameLobbyProps) {
  const router = useRouter()
  const [sessions, setSessions] = useState<GameSession[]>(initialSessions)
  const [storedSessions, setStoredSessions] = useState<StoredSession[]>([])
  const [newGameName, setNewGameName] = useState("")
  const [playerName, setPlayerName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null)

  // Load stored sessions on mount
  useEffect(() => {
    setStoredSessions(getAllStoredSessions())
  }, [])

  const gameUrl = (sessionId: string, player: { id: string; player_token?: string | null }) => {
    if (!player.player_token) {
      throw new Error("Player token was not created")
    }

    return `/game/${sessionId}?token=${player.player_token}`
  }

  const handleSinglePlayer = async () => {
    if (!playerName.trim()) return

    setIsCreating(true)
    try {
      const session = await createGameSession("Solo Adventure", true)
      const player = await joinGameSession(session.id, playerName)
      router.push(gameUrl(session.id, player))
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
      router.push(gameUrl(session.id, player))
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
      router.push(gameUrl(sessionId, player))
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
    <div className="min-h-screen bg-stone-950 text-stone-100">
      <div className="relative min-h-[52vh] overflow-hidden border-b border-stone-800">
        <Image
          src="/images/hero-banner.png"
          alt="Adventurers overlooking the realm of Eldoria"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,8,8,0.92),rgba(8,8,8,0.64),rgba(8,8,8,0.2))]" />
        <div className="relative z-10 mx-auto flex min-h-[52vh] max-w-6xl flex-col justify-end px-4 py-10">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium uppercase text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Original AI fantasy campaign
            </div>
            <h1 className="text-4xl font-bold text-stone-50 md:text-6xl">Eldoria: Living Realms</h1>
            <p className="mt-4 max-w-2xl text-base text-stone-200 md:text-xl">
              Create a hero, join a party, and push a persistent AI-led realm through battles, bargains, travel, and
              consequences.
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container px-4 py-10 mx-auto max-w-6xl relative z-10">
        {/* Resume Game Card - Only show if there are stored sessions */}
        {storedSessions.length > 0 && (
          <Card className="mb-8 border-emerald-500/30 bg-card/95 backdrop-blur">
            <CardHeader>
              <div className="flex items-center gap-2">
                <History className="w-6 h-6 text-emerald-500" />
                <h2 className="text-2xl font-semibold leading-none">Resume Adventure</h2>
              </div>
              <CardDescription>Continue where you left off</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {storedSessions.map((stored) => (
                  <div 
                    key={stored.sessionId} 
                    className="flex items-center justify-between p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors"
                  >
                    <div>
                      <div className="font-medium">
                        {stored.characterName || "Unnamed Hero"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Last played {new Date(stored.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => router.push(`/game/${stored.sessionId}?token=${stored.playerToken}`)}
                      >
                        Resume
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          clearSession(stored.sessionId)
                          setStoredSessions(getAllStoredSessions())
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Single Player Card */}
        <Card className="mb-8 border-amber-500/30 bg-card/95 backdrop-blur">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-6 h-6 text-amber-500" />
              <h2 className="text-2xl font-semibold leading-none">Begin Your Quest</h2>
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
              <h2 className="text-2xl font-semibold leading-none">Create Multiplayer Game</h2>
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
                  <h2 className="text-2xl font-semibold leading-none flex items-center gap-2">
                    <Users className="w-6 h-6" />
                    Available Games
                  </h2>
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
