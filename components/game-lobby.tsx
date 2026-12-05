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
import { ContentWarning } from "@/components/content-warning"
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
      const message = error instanceof Error ? error.message : ""
      toast.error(message || "Couldn't start the adventure. Check that the database is running.")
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
      const message = error instanceof Error ? error.message : ""
      toast.error(message || "Couldn't create the game.")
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
      const result = await leaveGameSession(gameId)
      setSessions(prev => prev.filter(s => s.id !== gameId))
      // Multiplayer with others present preserves the party (host transfers);
      // solo / last-member deletes the campaign outright.
      toast.success(
        "transferred" in result
          ? "You left the party — your campaign continues for the others."
          : "abandoned" in result
            ? "You left the adventure."
            : "Adventure deleted.",
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove game")
    } finally {
      setDeletingId(null)
    }
  }

  // Resumable campaigns: everything except finished games. This includes
  // multiplayer sessions still in the "waiting" lobby (badge "Lobby"), solo
  // games in progress ("Active"), and saved-and-exited solo games ("Paused").
  // Previously this excluded "waiting", so created-but-unstarted multiplayer
  // campaigns silently vanished from the lobby.
  const myActiveGames = sessions.filter(s => s.status !== "finished")
  const myFinishedGames = sessions.filter(s => s.status === "finished")

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      {/* Hero — cinematic banner with engraved frame */}
      <div className="relative h-[42vh] min-h-[260px] overflow-hidden corners">
        <Image
          src="/images/hero-banner.png"
          alt="Eldoria"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.09_0.01_55/0.45)] via-[oklch(0.09_0.01_55/0.55)] to-[oklch(0.09_0.01_55)]" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[oklch(0.09_0.01_55)] to-transparent" />

        {/* Top bar */}
        <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 sm:px-8 py-4">
          <span className="eyebrow reveal reveal-1">Eldoria · Living Realms</span>
          <div className="flex items-center gap-2 reveal reveal-1">
            {onShowTutorial && (
              <Button variant="outline" size="sm" onClick={onShowTutorial} className="btn-rune border-0">
                <BookOpen className="size-3.5 mr-1.5" />
                How to Play
              </Button>
            )}
            <AccountMenu />
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center justify-end text-center h-full px-4 pb-10">
          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-wide text-gilt reveal reveal-2 drop-shadow-[0_2px_18px_oklch(0.78_0.13_80/0.25)]">
            ELDORIA
          </h1>
          <div className="divider-ornate w-44 sm:w-64 my-4 reveal reveal-3" />
          <p className="max-w-md text-sm sm:text-base text-foreground/75 italic reveal reveal-3">
            An AI Dungeon Master. A world that remembers. Every choice carves the realm.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 py-8 space-y-5 max-w-lg mx-auto relative z-10">
        {/* Content advisory (dismissible) */}
        <ContentWarning />

        {/* Resume Games */}
        {myActiveGames.length > 0 && (
          <Card className="panel-ornate border-0 bg-transparent reveal reveal-4">
            <CardHeader className="py-3 px-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-display tracking-wide">
                  <History className="size-4 text-primary" />
                  Continue Your Tale
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={handleRefresh} disabled={isRefreshing} className="size-7" aria-label="Refresh game list">
                  <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-3 pt-0 space-y-2">
              {myActiveGames.map((game) => (
                <div key={game.id} className="flex items-center justify-between p-2.5 rounded-lg border border-primary/15 bg-[oklch(0.17_0.016_60/0.5)] hover:border-primary/35 transition-colors gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <Shield className="size-4 text-primary shrink-0" />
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
                    <Button size="sm" onClick={() => handleResumeGame(game.id)} className="h-7 px-3 text-xs btn-ember border-0">
                      Play
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Completed campaigns (read-only history) */}
        {myFinishedGames.length > 0 && (
          <Card className="panel-ornate border-0 bg-transparent reveal reveal-4">
            <CardHeader className="py-3 px-4">
              <CardTitle className="flex items-center gap-2 text-sm font-display tracking-wide text-muted-foreground">
                <BookOpen className="size-4" />
                Completed Tales
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3 pt-0 space-y-2">
              {myFinishedGames.map((game) => (
                <div key={game.id} className="flex items-center justify-between p-2.5 rounded-lg border border-border/40 bg-[oklch(0.15_0.012_60/0.4)] gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <History className="size-4 text-muted-foreground shrink-0" />
                    <p className="text-sm truncate text-muted-foreground">{game.name}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => handleResumeGame(game.id)} className="h-7 px-3 text-xs shrink-0">
                    View
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Player Name */}
        <div className="space-y-2 reveal reveal-4">
          <label htmlFor="lobby-player-name" className="eyebrow">Your Name</label>
          <Input
            id="lobby-player-name"
            placeholder="What shall the realm call you?"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && playerName.trim() && handleSinglePlayer()}
            disabled={isCreating}
            className="h-12 bg-[oklch(0.15_0.014_55/0.7)] border-primary/20 focus-visible:border-primary/50 text-base"
            autoComplete="off"
          />
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-1 p-1 rounded-lg border border-primary/15 bg-[oklch(0.14_0.013_55/0.7)] reveal reveal-5">
          <button
            onClick={() => setActiveTab("solo")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-md text-sm font-display tracking-wide transition-all ${
              activeTab === "solo"
                ? "bg-[oklch(0.2_0.02_70)] text-primary shadow-[inset_0_0_0_1px_oklch(0.78_0.13_80/0.25)]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="size-4" />
            Solo
          </button>
          <button
            onClick={() => setActiveTab("multiplayer")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-md text-sm font-display tracking-wide transition-all ${
              activeTab === "multiplayer"
                ? "bg-[oklch(0.2_0.02_70)] text-primary shadow-[inset_0_0_0_1px_oklch(0.78_0.13_80/0.25)]"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="size-4" />
            Multiplayer
          </button>
        </div>

        {/* Solo Tab */}
        {activeTab === "solo" && (
          <Card className="panel-ornate panel-ornate--hover border-0 bg-transparent reveal reveal-6">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="size-4 text-primary" />
                <span className="text-sm font-display tracking-wide">Quick Start</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4 italic">
                The Dungeon Master is waiting. Step into a solo tale woven just for you.
              </p>
              <Button
                className="w-full h-12 btn-ember border-0 font-display tracking-wide text-base"
                onClick={handleSinglePlayer}
                disabled={isCreating || !playerName.trim()}
              >
                {isCreating ? (
                  <><Sparkles className="size-4 mr-2 animate-spin" />Conjuring your world...</>
                ) : (
                  <><Swords className="size-4 mr-2" />Begin Your Adventure</>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Multiplayer Tab */}
        {activeTab === "multiplayer" && (
          <div className="space-y-3 reveal">
            {/* Join with Code */}
            <Card className="panel-ornate border-0 bg-transparent">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <LogIn className="size-4 text-primary" />
                  <span className="text-sm font-display tracking-wide">Join a Party</span>
                </div>
                <div className="flex gap-2">
                  <Input
                    aria-label="Invite code"
                    placeholder="Paste invite code..."
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    className="flex-1 h-11 bg-[oklch(0.15_0.014_55/0.7)] border-primary/20 focus-visible:border-primary/50"
                    autoComplete="off"
                  />
                  <Button
                    onClick={handleJoinWithCode}
                    disabled={!inviteCode.trim() || !playerName.trim() || joiningSessionId === "invite"}
                    className="h-11 px-5 btn-rune border-0"
                    variant="outline"
                  >
                    {joiningSessionId === "invite" ? "..." : "Join"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Create Game */}
            <Card className="panel-ornate panel-ornate--hover border-0 bg-transparent">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Plus className="size-4 text-primary" />
                  <span className="text-sm font-display tracking-wide">Forge a Campaign</span>
                </div>
                <div className="space-y-3">
                  <Input
                    aria-label="Campaign name"
                    placeholder="Name your campaign..."
                    value={newGameName}
                    onChange={(e) => setNewGameName(e.target.value)}
                    disabled={isCreating}
                    className="h-11 bg-[oklch(0.15_0.014_55/0.7)] border-primary/20 focus-visible:border-primary/50"
                  />
                  <Button
                    className="w-full h-11 btn-ember border-0 font-display tracking-wide"
                    onClick={handleCreateGame}
                    disabled={isCreating || !newGameName.trim() || !playerName.trim()}
                  >
                    {isCreating ? "Forging..." : "Create & Invite Friends"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Footer */}
        <div className="text-center pt-4 pb-6 space-y-2">
          <div className="divider-ornate w-24 mx-auto opacity-60" />
          <p className="text-xs text-muted-foreground">
            Play free as a guest — a handful of AI turns each day — or{" "}
            <a href="/signup" className="text-primary hover:underline">create an account</a>
            {" "}to keep your legend. <a href="/pricing" className="text-primary hover:underline">Upgrade</a>
          </p>
        </div>
      </div>
    </div>
  )
}
