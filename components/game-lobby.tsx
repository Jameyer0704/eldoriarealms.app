"use client"

import { useEffect, useState } from "react"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { IosInstallPrompt } from "@/components/pwa/ios-install-prompt"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createGameWithEmptyPlayer, joinGameSessionEmpty } from "@/app/actions/game-actions"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import { CUSTOM_SETTINGS, type CustomCompanionId, type CustomSettingId } from "@/lib/game/custom-world"
import { CampaignLibrary } from "@/components/game/campaign-library"
import { CustomWorldBuilder } from "@/components/game/custom-world-builder"
import { AccountMenu } from "@/components/auth/account-menu"
import { ContentWarning } from "@/components/content-warning"
import { Onboarding } from "@/components/onboarding"
import { coachStorageKey } from "@/lib/game/coach-marks"
import { FREE_DAILY_AI_TURNS } from "@/lib/billing/plans"
import { Users, Sparkles, LogIn, Plus, BookOpen } from "lucide-react"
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
import { DailyChronicleCard } from "@/components/game/daily-chronicle-card"
import { SampleTurnPreview } from "@/components/marketing/sample-turn-preview"
import { chronicleSeed, type DailyChronicleView } from "@/lib/game/daily-chronicle"

interface GameLobbyProps {
  initialCampaigns: CampaignLibraryCard[]
  legalStatus: LegalAcceptanceStatus
  recap: LobbyRecap | null
  chronicle: DailyChronicleView
  onShowTutorial?: () => void
}

export function GameLobby({ initialCampaigns, legalStatus, recap, chronicle }: GameLobbyProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const gameSettings = useGameSettingsSafe()
  const [difficulty, setDifficulty] = useState<DifficultyMode>(() => gameSettings.difficulty)
  const [coachNonce, setCoachNonce] = useState(0)
  const hasAdventures = initialCampaigns.length > 0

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
  const [showCustomWorld, setShowCustomWorld] = useState(false)
  const [playerName, setPlayerName] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("eldoria_player_name") ?? ""
    }
    return ""
  })
  const [newGameName, setNewGameName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null)
  const [showMultiplayer, setShowMultiplayer] = useState(false)
  const [inviteCode, setInviteCode] = useState("")
  const [legalResolved, setLegalResolved] = useState(legalStatus !== "required")
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null)

  useEffect(() => {
    trackFunnel("landing")
  }, [])

  useEffect(() => {
    const fromUrl = starterScenarioById(searchParams.get("scenario"))
    if (fromUrl) setSelectedScenarioId(fromUrl.id)
  }, [searchParams])

  const replayLobbyCoach = () => {
    try {
      localStorage.removeItem(coachStorageKey("lobby"))
    } catch {
      /* private mode */
    }
    setCoachNonce((n) => n + 1)
  }

  const persistPlayerName = () => {
    if (playerName.trim()) {
      localStorage.setItem("eldoria_player_name", playerName.trim())
    }
  }

  const startChronicle = async (view: DailyChronicleView) => {
    if (!playerName.trim()) {
      document.getElementById("lobby-player-name")?.focus()
      return
    }
    persistPlayerName()
    setIsCreating(true)
    try {
      gameSettings.setDifficulty(difficulty)
      const session = await createGameWithEmptyPlayer(
        view.title,
        true,
        false,
        difficulty,
        undefined,
        chronicleSeed(view),
      )
      router.push(`/game/${session.id}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : ""
      if (message === "FICTION_LIMIT") {
        toast.error("That hook can't start a story. Try a different one.")
      } else {
        toast.error(message || "Couldn't start the adventure. Check that the database is running.")
      }
      setIsCreating(false)
    }
  }

  const startCustomWorld = async (seed: {
    settingId: CustomSettingId
    companionId: CustomCompanionId
    premise: string
  }) => {
    if (!playerName.trim()) {
      document.getElementById("lobby-player-name")?.focus()
      return
    }
    persistPlayerName()
    setIsCreating(true)
    try {
      gameSettings.setDifficulty(difficulty)
      const setting = CUSTOM_SETTINGS.find((s) => s.id === seed.settingId)
      const session = await createGameWithEmptyPlayer(
        setting?.label ?? "Custom World",
        true,
        false,
        difficulty,
        undefined,
        {
          settingId: seed.settingId,
          companionId: seed.companionId,
          premise: seed.premise,
        },
      )
      router.push(`/game/${session.id}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : ""
      if (message === "FICTION_LIMIT") {
        toast.error("That hook can't start a story. Try a different one.")
      } else {
        toast.error(message || "Couldn't start the adventure. Check that the database is running.")
      }
      setIsCreating(false)
    }
  }

  const selectPreviewScenario = (id: string) => {
    const scenario = starterScenarioById(id)
    if (!scenario) return
    setSelectedScenarioId(scenario.id)
    document.getElementById("lobby-player-name")?.focus()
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
      await joinGameSessionEmpty(inviteCode.trim())
      router.push(`/game/${inviteCode.trim()}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to join game")
      setJoiningSessionId(null)
    }
  }

  return (
    <div className="min-h-[100dvh] bg-arcane grain text-foreground overflow-x-hidden touch-manipulation">
      <header className="relative h-[26dvh] min-h-[156px] max-h-[200px] md:h-[30dvh] md:min-h-[200px] md:max-h-[260px] w-full overflow-hidden bg-[oklch(0.11_0.012_55)]">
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
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[oklch(0.09_0.01_55/0.62)] via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-background from-[8%] via-background/75 to-transparent" />

        <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between gap-3 safe-area-inset-x safe-area-top px-4 py-2">
          <h1 className="font-display text-sm tracking-[0.32em] text-gilt">ELDORIA</h1>
          <div className="flex items-center gap-1">
            <nav className="hidden md:flex items-center" aria-label="Explore">
              <Link
                href="/worlds"
                className="inline-flex min-h-11 items-center px-3 text-sm text-foreground/80 hover:text-foreground"
              >
                Worlds
              </Link>
              <Link
                href="/pricing"
                className="inline-flex min-h-11 items-center px-3 text-sm text-foreground/80 hover:text-foreground"
              >
                Pricing
              </Link>
            </nav>
            <AccountMenu />
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center px-5 pb-5 text-center pointer-events-none">
          <p className="max-w-xl text-base text-foreground/95 italic font-sans leading-snug text-balance drop-shadow-[0_2px_14px_oklch(0.05_0.02_55/0.85)]">
            A living romance-and-fantasy novel where you are the hero. Every choice turns the page.
          </p>
        </div>
      </header>

      <main className="relative z-10 mt-0 w-full min-w-0 max-w-5xl mx-auto px-4 pb-[max(6.5rem,calc(5.5rem+env(safe-area-inset-bottom)))] space-y-6">
        <section
          aria-labelledby="start-adventure-heading"
          className="story-glass-panel mx-auto w-full max-w-xl p-4 space-y-3 sm:p-5"
        >
          <h2 id="start-adventure-heading" className="font-display text-xl tracking-wide text-gilt">
            Start Your Adventure
          </h2>
          <div className="space-y-1.5">
            <label htmlFor="lobby-player-name" className="text-sm font-medium">
              Hero name
            </label>
            <Input
              id="lobby-player-name"
              placeholder="e.g. Lysa, Mira, or your own"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && playerName.trim() && handleSinglePlayer()}
              disabled={isCreating}
              className="h-11 min-h-[44px] text-base md:text-base bg-[oklch(0.15_0.014_55/0.7)] border-primary/25 focus-visible:border-primary/50"
              autoComplete="name"
            />
          </div>
          <DifficultyPicker
            variant="pills"
            value={difficulty}
            onChange={(mode) => {
              setDifficulty(mode)
              gameSettings.setDifficulty(mode)
            }}
          />
          <Button
            className="touch-target w-full min-h-[44px] h-12 btn-ember border-0 font-display tracking-wide text-base font-semibold"
            onClick={handleSinglePlayer}
            disabled={isCreating || !playerName.trim()}
          >
            {isCreating ? (
              <>
                <Sparkles className="size-4 mr-2 animate-pulse" />
                Opening your book…
              </>
            ) : (
              <>
                <Sparkles className="size-4 mr-2" />
                Play Free
              </>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            {FREE_DAILY_AI_TURNS} free turns daily · No account needed
          </p>
        </section>

        <IosInstallPrompt />

        <div className="mx-auto w-full max-w-xl space-y-3">
          {hasAdventures && recap?.continueAdventure ? (
            <ContinueAdventureCard view={recap.continueAdventure} />
          ) : null}
          {hasAdventures && recap ? <StreakRecapCard recap={recap} /> : null}
          {hasAdventures ? <CampaignLibrary initialCards={initialCampaigns} /> : null}
          {coachNonce > 0 ? <Onboarding key={coachNonce} onComplete={() => undefined} /> : null}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
          <SampleTurnPreview onSelectScenario={selectPreviewScenario} />
          <DailyChronicleCard
            view={chronicle}
            disabled={isCreating}
            onPlay={(view) => {
              void startChronicle(view)
            }}
          />
        </div>

        <ScenarioGallery
          selectedId={selectedScenarioId}
          onSelect={setSelectedScenarioId}
          onPlay={(id) => void startSolo(id)}
          disabled={isCreating}
          onClearSelection={() => setSelectedScenarioId(null)}
        />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="min-h-11 rounded-md border border-primary/25 px-3 text-sm"
            aria-expanded={showCustomWorld}
            onClick={() => setShowCustomWorld((open) => !open)}
          >
            {showCustomWorld ? "Hide custom world" : "Custom world"}
          </button>
          <button
            type="button"
            className="min-h-11 rounded-md border border-primary/25 px-3 text-sm"
            aria-expanded={showMultiplayer}
            onClick={() => setShowMultiplayer((open) => !open)}
          >
            <Users className="mr-2 inline size-4" />
            {showMultiplayer ? "Hide party play" : "Play with friends"}
          </button>
        </div>
        {showCustomWorld ? (
          <CustomWorldBuilder
            disabled={isCreating}
            onBegin={(seed) => {
              void startCustomWorld(seed)
            }}
          />
        ) : null}

        {showMultiplayer ? (
          <div className="space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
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
                    className="flex-1 h-11 min-h-11 text-base md:text-base bg-[oklch(0.15_0.014_55/0.7)] border-primary/20 focus-visible:border-primary/50"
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
                    className="h-11 min-h-11 text-base md:text-base bg-[oklch(0.15_0.014_55/0.7)] border-primary/20 focus-visible:border-primary/50"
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
        ) : null}

        <ContentWarning />

        <div className="flex flex-wrap gap-2 min-w-0 text-xs text-muted-foreground">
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

        <Button type="button" variant="ghost" className="min-h-11 w-full text-muted-foreground text-sm" onClick={replayLobbyCoach}>
          <BookOpen className="size-3.5 mr-1.5" />
          How this works
        </Button>

        <LobbyPricingTeaser />

        <div className="text-center pt-4 space-y-2">
          <div className="divider-ornate w-24 mx-auto opacity-60" />
          <p className="text-xs text-muted-foreground">
            Play free as a guest. {FREE_DAILY_AI_TURNS} AI turns each day, then the story waits until tomorrow.{" "}
            <a href="/signup" className="text-primary hover:underline">
              Create an account
            </a>{" "}
            to keep your legend.{" "}
            <a href="/pricing" className="text-primary hover:underline">
              Upgrade
            </a>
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