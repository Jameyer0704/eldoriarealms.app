"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { createGameSession, getMyGameSessions, joinGameSession } from "@/app/actions/game-actions"
import type { GameSession } from "@/lib/types"
import { Users, Swords, User, Sparkles, History, RefreshCw, LogIn, Plus, Shield, LogOut } from "lucide-react"
import { authClient } from "@/lib/auth-client"

interface GameLobbyProps {
  initialSessions: GameSession[]
  isAuthenticated?: boolean
}

export function GameLobby({ initialSessions, isAuthenticated }: GameLobbyProps) {
  const router = useRouter()
  const [sessions, setSessions] = useState<GameSession[]>(initialSessions)
  const [playerName, setPlayerName] = useState("")
  const [newGameName, setNewGameName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<"solo" | "multiplayer">("solo")

  const handleSignOut = async () => {
    await authClient.signOut()
    router.push("/sign-in")
    router.refresh()
  }

  const handleSinglePlayer = async () => {
    if (!isAuthenticated) {
      router.push("/sign-in")
      return
    }
    if (!playerName.trim()) return
    setIsCreating(true)
    try {
      const session = await createGameSession("Solo Adventure", true)
      const player = await joinGameSession(session.id, playerName)
      router.push(`/game/${session.id}`)
    } catch (error) {
      console.error("Failed to create single player game:", error)
      setIsCreating(false)
    }
  }

  const handleCreateGame = async () => {
    if (!isAuthenticated) {
      router.push("/sign-in")
      return
    }
    if (!newGameName.trim() || !playerName.trim()) return
    setIsCreating(true)
    try {
      const session = await createGameSession(newGameName)
      const player = await joinGameSession(session.id, playerName)
      router.push(`/game/${session.id}`)
    } catch (error) {
      console.error("Failed to create game:", error)
      setIsCreating(false)
    }
  }

  const handleJoinGame = async (sessionId: string) => {
    if (!isAuthenticated) {
      router.push("/sign-in")
      return
    }
    if (!playerName.trim()) return
    setJoiningSessionId(sessionId)
    try {
      const player = await joinGameSession(sessionId, playerName)
      router.push(`/game/${sessionId}`)
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to join game")
      setJoiningSessionId(null)
    }
  }

  const handleResumeGame = (sessionId: string) => {
    router.push(`/game/${sessionId}`)
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      const updatedSessions = await getMyGameSessions()
      setSessions(updatedSessions)
    } catch (error) {
      console.error("Failed to refresh sessions:", error)
    }
    setIsRefreshing(false)
  }

  // Filter sessions: user's active games (for resume) vs open lobbies (for join)
  const myActiveGames = sessions.filter(s => s.status === "active" || s.status === "paused")
  const openLobbies = sessions.filter(s => s.status === "waiting")

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* ── Hero Banner ── */}
      <div className="relative h-[45vh] min-h-[280px] overflow-hidden border-b border-border">
        <Image
          src="/images/hero-banner.png"
          alt="Eldoria fantasy realm banner"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/30 to-transparent" />

        {/* Auth buttons in top right */}
        <div className="absolute top-4 right-4 z-20 flex gap-2">
          {isAuthenticated ? (
            <Button variant="outline" size="sm" onClick={handleSignOut} className="bg-background/80 backdrop-blur">
              <LogOut className="size-4 mr-2" />
              Sign Out
            </Button>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => router.push("/sign-in")} className="bg-background/80 backdrop-blur">
                Sign In
              </Button>
              <Button size="sm" onClick={() => router.push("/sign-up")} className="bg-primary text-primary-foreground">
                Sign Up
              </Button>
            </>
          )}
        </div>

        {/* Hero text */}
        <div className="relative z-10 flex flex-col justify-end h-full px-4 pb-6 sm:px-8 sm:pb-10 max-w-5xl mx-auto">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 w-fit">
            <Sparkles className="size-3.5 text-accent" />
            <span className="text-xs font-medium text-accent">AI-Powered Fantasy Campaign</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-foreground leading-tight text-balance">
            Eldoria: Living Realms
          </h1>
          <p className="mt-2 max-w-xl text-sm sm:text-base text-muted-foreground leading-relaxed text-pretty">
            Enter a persistent world where every choice echoes. Battle monsters, forge alliances, and carve your legend.
          </p>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-6">
        {/* Resume Card - Show user's active/paused games */}
        {isAuthenticated && myActiveGames.length > 0 && (
          <Card className="border-accent/30 bg-accent/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-display tracking-wide">
                <History className="size-5 text-accent" />
                Resume Adventure
              </CardTitle>
              <CardDescription>Continue where you left off</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {myActiveGames.map((game) => (
                <div
                  key={game.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-accent/20 bg-accent/5 hover:bg-accent/10 transition-colors gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-8 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                      <Shield className="size-4 text-accent" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">
                        {game.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {game.status === "paused" ? "Paused" : "In Progress"}
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="bg-accent text-accent-foreground hover:bg-accent/90 h-8"
                    onClick={() => handleResumeGame(game.id)}
                  >
                    Resume
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Player Name (shared) */}
        <Card className="border-border">
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="player-name" className="text-sm font-medium">
                  Your Adventurer Name
                </Label>
                <Input
                  id="player-name"
                  placeholder="Enter your name..."
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && playerName.trim()) handleSinglePlayer()
                  }}
                  disabled={isCreating}
                  className="bg-input text-base"
                />
              </div>
              {!isAuthenticated && (
                <p className="text-xs text-muted-foreground">
                  <button onClick={() => router.push("/sign-in")} className="text-primary underline">Sign in</button> to save your progress
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Mode Tabs */}
        <div className="flex gap-2 p-1 bg-muted rounded-lg">
          <button
            onClick={() => setActiveTab("solo")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
              activeTab === "solo"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="size-4" />
            Solo Adventure
          </button>
          <button
            onClick={() => setActiveTab("multiplayer")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
              activeTab === "multiplayer"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="size-4" />
            Multiplayer
          </button>
        </div>

        {/* Solo Tab */}
        {activeTab === "solo" && (
          <Card className="border-primary/30">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 font-display tracking-wide text-lg">
                <Sparkles className="size-5 text-primary" />
                Begin Your Quest
              </CardTitle>
              <CardDescription>
                Dive into a solo AI-led campaign. Your world, your legend.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full"
                size="lg"
                onClick={handleSinglePlayer}
                disabled={isCreating || !playerName.trim()}
              >
                {isCreating ? (
                  <>
                    <Sparkles data-icon="inline-start" className="animate-spin" />
                    Creating your world...
                  </>
                ) : (
                  <>
                    <Swords data-icon="inline-start" />
                    Play Now
                  </>
                )}
              </Button>
              {!playerName.trim() && (
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Enter your name above to begin
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Multiplayer Tab */}
        {activeTab === "multiplayer" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Create Game */}
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 font-display tracking-wide text-base">
                  <Plus className="size-4 text-primary" />
                  Create Game
                </CardTitle>
                <CardDescription>Start a party for up to 4 players</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="game-name" className="text-xs">Campaign Name</Label>
                  <Input
                    id="game-name"
                    placeholder="The Dragon's Lair..."
                    value={newGameName}
                    onChange={(e) => setNewGameName(e.target.value)}
                    disabled={isCreating}
                    className="bg-input"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleCreateGame}
                  disabled={isCreating || !newGameName.trim() || !playerName.trim()}
                >
                  {isCreating ? "Creating..." : "Create Game"}
                </Button>
              </CardContent>
            </Card>

            {/* Join Game */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 font-display tracking-wide text-base">
                      <LogIn className="size-4" />
                      Join Game
                    </CardTitle>
                    <CardDescription>Join an open lobby</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className="size-8"
                  >
                    <RefreshCw className={`size-4 ${isRefreshing ? "animate-spin" : ""}`} />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {openLobbies.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="size-10 mx-auto text-muted-foreground/40 mb-3" />
                    <p className="text-sm text-muted-foreground">No games available</p>
                    <p className="text-xs text-muted-foreground/70 mt-1">Create one to get started</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {openLobbies.map((session) => (
                      <div
                        key={session.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary/40 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{session.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge
                              variant="secondary"
                              className="text-[10px]"
                            >
                              Open
                            </Badge>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleJoinGame(session.id)}
                          disabled={!playerName.trim() || joiningSessionId === session.id}
                          className="ml-3 shrink-0"
                        >
                          {joiningSessionId === session.id ? "Joining..." : "Join"}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Footer */}
        <Separator />
        <p className="text-center text-xs text-muted-foreground pb-4">
          Eldoria: Living Realms — Powered by AI. Every adventure is unique.
        </p>
      </div>
    </div>
  )
}
