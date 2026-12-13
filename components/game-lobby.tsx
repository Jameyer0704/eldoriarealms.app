"use client"

import { useEffect, useState } from "react"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { IosInstallPrompt } from "@/components/pwa/ios-install-prompt"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { CachedArtImage } from "@/components/art/cached-art-image"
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
import { Onboarding } from "@/components/onboarding"
import { COACH_REPLAY_EVENT } from "@/lib/game/coach-marks"
import { FREE_DAILY_AI_TURNS } from "@/lib/billing/plans"
import { Users, Sparkles, History, RefreshCw, LogIn, Plus, Shield, Link2, Check, BookOpen, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { LobbyPricingTeaser } from "@/components/marketing/lobby-pricing-teaser"
import { SiteFooter } from "@/components/legal/site-footer"
import { TermsReacceptDialog } from "@/components/legal/terms-reaccept-dialog"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import type { LobbyRecap } from "@/app/actions/retention-actions"
import { StreakRecapCard } from "@/components/game/streak-recap-card"
import { ContinueAdventureCard } from "@/components/game/continue-adventure-card"
import { DifficultyPicker } from "@/components/game/difficulty-picker"
import { useGameSettingsSafe } from "@/contexts/game-settings"
import type { DifficultyMode } from "@/lib/game/difficulty"
import { parseDifficultyMode } from "@/lib/game/difficulty"
import { ScenarioGallery } from "@/components/game/scenario-gallery"
import { starterScenarioById } from "@/lib/game/starter-scenarios"

interface GameLobbyProps {
  initialSessions: GameSession[]
  legalStatus: LegalAcceptanceStatus
  recap: LobbyRecap | null
  onShowTutorial?: () => void
}

export function GameLobby({ initialSessions, legalStatus, recap }: GameLobbyProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const gameSettings = useGameSettingsSafe()
  const [difficulty, setDifficulty] = useState<DifficultyMode>(() => gameSettings.difficulty)

  useEffect(() => {
    try {
      const stored = localStorage.getItem("eldoria_settings")
      if (stored) {
        const parsed = JSON.parse(stored)
        setDifficulty(parseDifficultyMode(parsed.difficulty))
      }
    } catch {
      /* ignore */
    }
  }, [])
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
  const [showMultiplayer, setShowMultiplayer] = useState(false)
  const [inviteCode, setInviteCode] = useState("")
  const [copiedInvite, setCopiedInvite] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [legalResolved, setLegalResolved] = useState(legalStatus !== "required")
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null)

  useEffect(() => {
    trackFunnel("landing")
  }, [])

  useEffect(() => {
    const fromUrl = starterScenarioById(searchParams.get("scenario"))
    if (fromUrl) setSelectedScenarioId(fromUrl.id)
  }, [searchParams])

  const persistPlayerName = () => {
    if (playerName.trim()) {
      localStorage.setItem("eldoria_player_name", playerName.trim())
    }
  }

  const startSolo = async (scenarioId?: string) => {
    if (!playerName.trim()) {
      document.getElementById("lobby-player-name")?.focus()
      return
    }
    const scenario = scenarioId ? starterScenarioById(scenarioId) : undefined
    persistPlayerName()
    if (scenario) sessionStorage.setItem("eldoria-archetype-hint", scenario.archetypeId)
    setIsCreating(true)
    try {
      gameSettings.setDifficulty(difficulty)
      const session = await createGameWithEmptyPlayer(
        scenario?.title ?? "Solo Adventure",
        true,
        false,
        difficulty,
        scenario?.id,
      )
      router.push(`/game/${session.id}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : ""
      toast.error(message || "Couldn't start the adventure. Check that the database is running.")
      setIsCreating(false)
    }
  }

  const handleSinglePlayer = async () => {
    await startSolo(selectedScenarioId ?? undefined)
  }

  const handleCreateGame = async () => {
    if (!newGameName.trim() || !playerName.trim()) return
    persistPlayerName()
    setIsCreating(true)
    try {
      // Creates session + empty player row; game page will show CharacterCreator
      gameSettings.setDifficulty(difficulty)
      const session = await createGameWithEmptyPlayer(newGameName, false, false, difficulty)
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
    <div className="min-h-[100dvh] bg-arcane grain text-foreground overflow-x-hidden touch-manipulation">
      {/* Full-bleed hero — tuned for iPhone safe areas & subject focal point */}
      <header className="relative h-[38dvh] min-h-[220px] max-h-[420px] w-full overflow-hidden corners bg-[oklch(0.11_0.012_55)]">
        <CachedArtImage
          assetKey="landing.hero"
          version="2"
          alt="Eldoria — fantasy realm"
          fill
          priority
          sizes="100vw"
          objectPosition="66% 50%"
          className="object-cover"
          fallbackSrc="/images/hero-banner.png"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.09_0.01_55/0.78)] via-[oklch(0.09_0.01_55/0.35)] to-[oklch(0.09_0.01_55/0.94)]" />
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[oklch(0.09_0.01_55)] via-[oklch(0.09_0.01_55/0.88)] to-transparent" />

        <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between safe-area-inset-x safe-area-top px-4 py-3">
          <span className="eyebrow text-[11px] reveal reveal-1">Eldoria</span>
          <AccountMenu />
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center text-center px-5 pb-10 pointer-events-none">
          <h1 className="font-display text-[2.65rem] leading-none sm:text-6xl font-bold tracking-wide text-gilt reveal reveal-2 drop-shadow-[0_4px_28px_oklch(0.05_0.02_55/0.9)]">
            ELDORIA
          </h1>
          <div className="divider-ornate w-40 sm:w-64 my-3 reveal reveal-3 opacity-90" />
          <p className="max-w-[22rem] sm:max-w-lg text-base text-foreground/95 italic font-sans leading-relaxed reveal reveal-3 text-balance drop-shadow-[0_2px_14px_oklch(0.05_0.02_55/0.85)]">
            A living romance-and-fantasy novel where you are the hero. Every choice turns the page.
          </p>
        </div>
      </header>

      <main className="relative z-10 -mt-7 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-4 max-w-lg mx-auto">
        <IosInstallPrompt />
        {recap?.continueAdventure ? <ContinueAdventureCard view={recap.continueAdventure} /> : null}
        {/* Resume Games */}
        {myActiveGames.length > 0 && (
          <Card className="panel-ornate border-0 bg-transparent reveal reveal-4">
            <CardHeader className="py-3 px-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-display tracking-wide">
                  <History className="size-4 text-primary" />
                  Continue Your Tale
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={handleRefresh} disabled={isRefreshing} className="size-11 sm:size-9" aria-label="Refresh game list">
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
                    <Button variant="ghost" size="icon" onClick={() => copyInviteLink(game.id)} className="size-10 sm:size-9" aria-label="Copy invite link">
                      {copiedInvite === game.id ? <Check className="size-3.5 text-green-500" /> : <Link2 className="size-3.5" />}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-11 text-destructive hover:text-destructive hover:bg-destructive/10"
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
                    {game.id !== recap?.continueAdventure?.sessionId ? (
                      <Button
                        size="sm"
                        onClick={() => handleResumeGame(game.id)}
                        className="min-h-10 h-10 px-4 text-xs btn-ember border-0"
                      >
                        Continue
                      </Button>
                    ) : null}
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

        {recap ? <StreakRecapCard recap={recap} /> : null}

        <Onboarding onComplete={() => undefined} />

        {/* Player Name */}
        <div className="space-y-2 reveal reveal-4">
          <label htmlFor="lobby-player-name" className="eyebrow">Name for your story</label>
          <Input
            id="lobby-player-name"
            placeholder="e.g. Lysa, Mira, or your own"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && playerName.trim() && handleSinglePlayer()}
            disabled={isCreating}
            className="h-12 min-h-12 bg-[oklch(0.15_0.014_55/0.7)] border-primary/25 focus-visible:border-primary/50 text-base"
            autoComplete="name"
          />
        </div>

        <ScenarioGallery
          selectedId={selectedScenarioId}
          onSelect={setSelectedScenarioId}
          onPlay={(id) => void startSolo(id)}
          disabled={isCreating}
          onClearSelection={() => setSelectedScenarioId(null)}
        />

        <Card className="story-glass-panel border-0 reveal reveal-5 shadow-none max-w-full">
          <CardContent className="p-5 space-y-4">
            <DifficultyPicker
              value={difficulty}
              onChange={(mode) => {
                setDifficulty(mode)
                gameSettings.setDifficulty(mode)
              }}
            />
            <Button
              className="touch-target w-full min-h-12 h-12 btn-ember border-0 font-display tracking-wide text-base"
              onClick={handleSinglePlayer}
              disabled={isCreating || !playerName.trim()}
            >
              {isCreating ? (
                <><Sparkles className="size-4 mr-2 animate-pulse" />Opening your book…</>
              ) : (
                <><Sparkles className="size-4 mr-2" />Play free</>
              )}
            </Button>
            <p className="text-center text-xs text-muted-foreground mt-3">
              Free · {FREE_DAILY_AI_TURNS} turns each day · no download
            </p>
            <Button
              type="button"
              variant="ghost"
              className="w-full mt-2 min-h-11 text-muted-foreground text-sm"
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent(COACH_REPLAY_EVENT, { detail: { id: "lobby" } }),
                )
              }}
            >
              <BookOpen className="size-3.5 mr-1.5" />
              How this works
            </Button>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2 min-w-0 text-xs text-muted-foreground reveal reveal-5">
          <span className="rounded-full border border-primary/15 bg-[oklch(0.15_0.012_60/0.45)] px-2.5 py-1">
            Choices, not a script
          </span>
          <span className="rounded-full border border-primary/15 bg-[oklch(0.15_0.012_60/0.45)] px-2.5 py-1">
            Dice when it matters
          </span>
          <span className="rounded-full border border-primary/15 bg-[oklch(0.15_0.012_60/0.45)] px-2.5 py-1">
            Your story stays in this browser
          </span>
        </div>

        <ContentWarning />

        <Button
          type="button"
          variant="outline"
          className="w-full min-h-11 border-primary/20 reveal reveal-6"
          onClick={() => setShowMultiplayer((open) => !open)}
        >
          <Users className="size-4 mr-2" />
          {showMultiplayer ? "Hide party play" : "Play with friends"}
        </Button>

        {showMultiplayer && (
          <div className="space-y-3 reveal animate-in fade-in slide-in-from-top-1 duration-200">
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

        <div className="reveal reveal-4 hidden sm:block">
          <LobbyPricingTeaser />
        </div>
        <Link
          href="/pricing"
          className="reveal reveal-4 sm:hidden inline-flex min-h-11 items-center text-sm text-primary hover:underline"
        >
          {FREE_DAILY_AI_TURNS} free turns a day — See plans
        </Link>

        <div className="text-center pt-4 space-y-2">
          <div className="divider-ornate w-24 mx-auto opacity-60" />
          <p className="text-xs text-muted-foreground">
            Play free as a guest. {FREE_DAILY_AI_TURNS} AI turns each day, then the story waits until tomorrow.{" "}
            <a href="/signup" className="text-primary hover:underline">Create an account</a>
            {" "}to keep your legend. <a href="/pricing" className="text-primary hover:underline">Upgrade</a>
          </p>
        </div>
        <SiteFooter />
      </main>

      <TermsReacceptDialog
        open={legalStatus === "required" && !legalResolved}
        onResolved={() => setLegalResolved(true)}
      />
    </div>
  )
}
