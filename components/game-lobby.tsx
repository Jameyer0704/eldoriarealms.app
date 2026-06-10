"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { createGameWithEmptyPlayer, getMyGameSessions, joinGameSessionEmpty, leaveGameSession } from "@/app/actions/game-actions"
import type { GameSession } from "@/lib/types"
import { AccountMenu } from "@/components/auth/account-menu"
import { Users, Swords, User, Sparkles, History, RefreshCw, LogIn, Plus, Shield, Link2, Check, BookOpen, Trash2 } from "lucide-react"
import { toast } from "sonner"

interface GameLobbyProps {
  initialSessions: GameSession[]
  onShowTutorial?: () => void
}

export function GameLobby({ initialSessions, onShowTutorial }: GameLobbyProps) {
  const router = useRouter()
  const [sessions, setSessions] = useState<GameSession[]>(initialSessions)
  const [playerName, setPlayerName] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("eldoria_player_name") ?? ""
    }
    return ""
  })
  const [newGameName, setNewGameName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<"solo" | "multiplayer">("solo")
  const [inviteCode, setInviteCode] = useState("")
  const [copiedInvite, setCopiedInvite] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const persistPlayerName = () => {
    if (playerName.trim()) {
      localStorage.setItem("eldoria_player_name", playerName.trim())
    }
  }

  const handleSinglePlayer = async () => {
    if (!playerName.trim()) return
    persistPlayerName()
    setIsCreating(true)
    try {
      // Creates session + empty player row; game page will show CharacterCreator
      const session = await createGameWithEmptyPlayer("Solo Adventure", true)
      router.push(`/game/${session.id}`)
    } catch (error) {
      console.error("Failed to create single player game:", error)
      setIsCreating(false)
    }
  }

  const handleCreateGame = async () => {
    if (!newGameName.trim() || !playerName.trim()) return
    persistPlayerName()
    setIsCreating(true)
    try {
      // Creates session + empty player row; game page will show CharacterCreator
      const session = await createGameWithEmptyPlayer(newGameName)
      router.push(`/game/${session.id}`)
    } catch (error) {
      console.error("Failed to create game:", error)
      setIsCreating(false)
    }
  }

  const handleJoinWithCode = async () => {
    if (!inviteCode.trim() || !playerName.trim()) return
    persistPlayerName()
    setJoiningSessionId("invite")
    try {
      // Creates an empty player row; game page will show CharacterCreator
      await joinGameSessionEmpty(inviteCode.trim())
      router.push(`/game/${inviteCode.trim()}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to join game")
      setJoiningSessionId(null)
    }
  }

  const handleResumeGame = (sessionId: string) => {
    router.push(`/game/${sessionId}`)
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      const dbSessions = await getMyGameSessions()
      // DB records already match the GameSession shape.
      setSessions(dbSessions)
    } catch (error) {
      console.error("Failed to refresh sessions:", error)
    }
    setIsRefreshing(false)
  }

  const copyInviteLink = (sessionId: string) => {
    const link = `${window.location.origin}/join/${sessionId}`
    navigator.clipboard.writeText(link)
    setCopiedInvite(sessionId)
    setTimeout(() => setCopiedInvite(null), 2000)
  }

  const handleLeaveGame = async (gameId: string) => {
    setDeletingId(gameId)
    try {
      await leaveGameSession(gameId)
      setSessions(prev => prev.filter(s => s.id !== gameId))
      toast.success("Adventure deleted")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove game")
    } finally {
      setDeletingId(null)
    }
  }

  // Filter sessions
  const myActiveGames = sessions.filter(s => s.status === "playing" || s.status === "paused")

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Hero - Compact for mobile */}
      <div className="relative h-[35vh] min-h-[200px] overflow-hidden">
        <Image
          src="/images/hero-banner.png"
          alt="Eldoria"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/60 to-background" />
        
        <div className="relative z-10 flex flex-col justify-end h-full px-4 pb-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="size-4 text-primary" />
            <span className="text-xs font-medium text-primary">AI-Powered D&D</span>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold leading-tight">Eldoria</h1>
              <p className="text-xs text-muted-foreground mt-1">Your adventure awaits</p>
            </div>
            <div className="flex items-center gap-2">
              {onShowTutorial && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onShowTutorial}
                  className="shrink-0 bg-background/60 backdrop-blur-sm border-primary/30 hover:bg-background/80 hover:border-primary/60"
                >
                  <BookOpen className="size-3.5 mr-1.5" />
                  How to Play
                </Button>
              )}
              <AccountMenu />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Tight spacing for mobile */}
      <div className="px-4 py-4 space-y-4 max-w-lg mx-auto">
        {/* Resume Games */}
        {myActiveGames.length > 0 && (
          <Card className="border-accent/30 bg-accent/5">
            <CardHeader className="py-3 px-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <History className="size-4 text-accent" />
                  Continue Playing
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={handleRefresh} disabled={isRefreshing} className="size-7" aria-label="Refresh game list">
                  <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-3 pt-0 space-y-2">
              {myActiveGames.map((game) => (
                <div key={game.id} className="flex items-center justify-between p-2.5 rounded-lg border border-accent/20 bg-accent/5 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <Shield className="size-4 text-accent shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{game.name}</p>
                      <Badge variant="outline" className="text-[10px] h-4 mt-0.5">
                        {game.status === "waiting" ? "Lobby" : game.status === "paused" ? "Paused" : "Active"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => copyInviteLink(game.id)} className="size-7" aria-label="Copy invite link">
                      {copiedInvite === game.id ? <Check className="size-3.5 text-green-500" /> : <Link2 className="size-3.5" />}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                          disabled={deletingId === game.id}
                          aria-label="Delete adventure"
                        >
                          {deletingId === game.id
                            ? <RefreshCw className="size-3.5 animate-spin" />
                            : <Trash2 className="size-3.5" />
                          }
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this adventure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This permanently deletes the game and its history. This can&apos;t be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => handleLeaveGame(game.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <Button size="sm" onClick={() => handleResumeGame(game.id)} className="h-7 px-3 text-xs">
                      Play
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Player Name */}
        <div className="space-y-2">
          <label htmlFor="lobby-player-name" className="text-sm font-medium">Your Name</label>
          <Input
            id="lobby-player-name"
            placeholder="Enter your name..."
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && playerName.trim() && handleSinglePlayer()}
            disabled={isCreating}
            className="h-11"
            autoComplete="off"
          />
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-1 p-1 bg-muted rounded-lg">
          <button
            onClick={() => setActiveTab("solo")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === "solo" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <User className="size-4" />
            Solo
          </button>
          <button
            onClick={() => setActiveTab("multiplayer")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === "multiplayer" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Users className="size-4" />
            Multiplayer
          </button>
        </div>

        {/* Solo Tab */}
        {activeTab === "solo" && (
          <Card className="border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="size-4 text-primary" />
                <span className="text-sm font-medium">Quick Start</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Jump into an AI-led solo adventure instantly.
              </p>
              <Button className="w-full h-11" onClick={handleSinglePlayer} disabled={isCreating || !playerName.trim()}>
                {isCreating ? (
                  <><Sparkles className="size-4 mr-2 animate-spin" />Creating...</>
                ) : (
                  <><Swords className="size-4 mr-2" />Start Adventure</>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Multiplayer Tab */}
        {activeTab === "multiplayer" && (
          <div className="space-y-3">
            {/* Join with Code */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <LogIn className="size-4" />
                  <span className="text-sm font-medium">Join Game</span>
                </div>
                <div className="flex gap-2">
                  <Input
                    aria-label="Invite code"
                    placeholder="Paste invite code..."
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    className="flex-1 h-10"
                    autoComplete="off"
                  />
                  <Button 
                    onClick={handleJoinWithCode} 
                    disabled={!inviteCode.trim() || !playerName.trim() || joiningSessionId === "invite"}
                    className="h-10 px-4"
                  >
                    {joiningSessionId === "invite" ? "..." : "Join"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Create Game */}
            <Card className="border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Plus className="size-4 text-primary" />
                  <span className="text-sm font-medium">Create Game</span>
                </div>
                <div className="space-y-3">
                  <Input
                    aria-label="Campaign name"
                    placeholder="Campaign name..."
                    value={newGameName}
                    onChange={(e) => setNewGameName(e.target.value)}
                    disabled={isCreating}
                    className="h-10"
                  />
                  <Button
                    className="w-full h-10"
                    onClick={handleCreateGame}
                    disabled={isCreating || !newGameName.trim() || !playerName.trim()}
                  >
                    {isCreating ? "Creating..." : "Create & Share"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-[10px] text-muted-foreground pt-2 pb-4">
          No account needed. Your progress saves automatically.
        </p>
      </div>
    </div>
  )
}
