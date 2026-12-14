"use client"

import { useEffect, useState } from "react"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { IosInstallPrompt } from "@/components/pwa/ios-install-prompt"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { getImageProps } from "next/image"
import { HomeExpanse } from "@/components/marketing/home-expanse"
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
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"
import { DisclosureSheet } from "@/components/ui/disclosure-sheet"
import { signupRedirect } from "@/lib/auth-return-path"

interface GameLobbyProps {
  initialCampaigns: CampaignLibraryCard[]
  legalStatus: LegalAcceptanceStatus
  recap: LobbyRecap | null
  chronicle: DailyChronicleView
  signedIn: boolean
  onShowTutorial?: () => void
}

export function GameLobby({ initialCampaigns, legalStatus, recap, chronicle, signedIn }: GameLobbyProps) {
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
  const [taleSheetOpen, setTaleSheetOpen] = useState(false)
  const hasContinue = hasAdventures && Boolean(recap?.continueAdventure)

  const guardSignedIn = (): boolean => {
    if (signedIn) return true
    router.push(signupRedirect("/"))
    return false
  }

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
    if (!guardSignedIn()) return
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
    if (!guardSignedIn()) return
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
    if (!guardSignedIn()) return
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
    if (!guardSignedIn()) return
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
    if (!guardSignedIn()) return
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

  const heroAlt = "A woman in a violet cloak faces a moonlit floating castle."
  const heroCommon = { alt: heroAlt, sizes: "100vw" }
  const {
    props: { srcSet: heroDesktop },
  } = getImageProps({
    ...heroCommon,
    width: 1280,
    height: 720,
    quality: 80,
    src: "/images/hero-desktop-16x9.jpg",
  })
  const {
    props: { srcSet: heroMobile, ...heroImg },
  } = getImageProps({
    ...heroCommon,
    width: 720,
    height: 1280,
    quality: 75,
    priority: true,
    src: "/images/hero-mobile-9x16.jpg",
  })

  return (
    <div className="min-h-[100dvh] bg-background text-foreground overflow-x-hidden touch-manipulation">
      <header className="relative h-[85dvh] min-h-[32rem] w-full overflow-hidden bg-background md:h-[min(78dvh,56.25vw)]">
        <picture>
          <source media="(min-width: 768px)" srcSet={heroDesktop} />
          <img
            {...heroImg}
            alt={heroAlt}
            sizes="100vw"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[center_30%]"
          />
        </picture>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-background/80 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-background from-10% via-background/75 to-transparent" />
        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-end gap-1 safe-area-inset-x px-4 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <nav className="hidden md:flex items-center" aria-label="Explore">
            <Link
              href="/worlds"
              className="inline-flex min-h-11 items-center px-3 text-base text-foreground"
            >
              Worlds
            </Link>
            <Link
              href="/pricing"
              className="inline-flex min-h-11 items-center px-3 text-base text-foreground"
            >
              Pricing
            </Link>
          </nav>
          <AccountMenu />
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 mx-auto w-full max-w-xl space-y-4 px-5 pb-[max(6.5rem,calc(5.5rem+env(safe-area-inset-bottom)))]">
          <h1 className="font-display text-5xl text-foreground md:text-6xl">Eldoria</h1>
          <p className="max-w-md text-lg text-foreground/90">
            A story that remembers the way you choose.
          </p>
          {!hasContinue && !signedIn ? (
            <PrimaryAction href={signupRedirect("/")}>Create your free account</PrimaryAction>
          ) : null}
          {!hasContinue && signedIn ? (
            <PrimaryAction type="button" onClick={() => setTaleSheetOpen(true)}>
              Begin a tale
            </PrimaryAction>
          ) : null}
          <p className="text-base text-foreground/80">
            {FREE_DAILY_AI_TURNS} free turns daily. A free account keeps your tale.
          </p>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full min-w-0 max-w-5xl overflow-x-hidden px-4 pb-[max(6.5rem,calc(5.5rem+env(safe-area-inset-bottom)))]">
        <HomeExpanse
          playHref={(scenarioId) =>
            signedIn ? `/?scenario=${scenarioId}` : signupRedirect(`/?scenario=${scenarioId}`)
          }
        />
        <section
          aria-labelledby="start-adventure-heading"
          className="mx-auto w-full max-w-xl min-w-0 space-y-4 py-6"
        >
          <h2 id="start-adventure-heading" className="font-display text-3xl text-foreground">
            Start a tale
          </h2>
          <p className="text-base text-muted-foreground">
            Name your hero, then pick a realm, a chronicle, or a world of your own.
          </p>
          <DisclosureSheet
            trigger="Choose a tale"
            title="Choose a tale"
            open={taleSheetOpen}
            onOpenChange={setTaleSheetOpen}
          >
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <label htmlFor="lobby-player-name" className="text-base font-medium">
                  Hero name
                </label>
                <Input
                  id="lobby-player-name"
                  placeholder="e.g. Lysa, Mira, or your own"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && playerName.trim() && handleSinglePlayer()}
                  disabled={isCreating}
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
              <IosInstallPrompt />
              <SampleTurnPreview onSelectScenario={selectPreviewScenario} />
              <DailyChronicleCard
                view={chronicle}
                disabled={isCreating}
                onPlay={(view) => {
                  void startChronicle(view)
                }}
              />
              <ScenarioGallery
                selectedId={selectedScenarioId}
                onSelect={setSelectedScenarioId}
                onPlay={(id) => void startSolo(id)}
                disabled={isCreating}
                onClearSelection={() => setSelectedScenarioId(null)}
              />
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  className="min-h-11 rounded-md border border-border px-3 text-base"
                  aria-expanded={showCustomWorld}
                  onClick={() => setShowCustomWorld((open) => !open)}
                >
                  {showCustomWorld ? "Hide custom world" : "Custom world"}
                </button>
                <button
                  type="button"
                  className="min-h-11 rounded-md border border-border px-3 text-base"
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
                <div className="space-y-3">
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <LogIn className="size-4 text-primary" />
                        <span className="text-base font-medium">Join a party</span>
                      </div>
                      <div className="flex gap-2">
                        <Input
                          aria-label="Invite code"
                          placeholder="Paste invite code..."
                          value={inviteCode}
                          onChange={(e) => setInviteCode(e.target.value)}
                          className="flex-1"
                          autoComplete="off"
                        />
                        <Button
                          onClick={handleJoinWithCode}
                          disabled={!inviteCode.trim() || !playerName.trim() || joiningSessionId === "invite"}
                          variant="outline"
                        >
                          {joiningSessionId === "invite" ? "..." : "Join"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Plus className="size-4 text-primary" />
                        <span className="text-base font-medium">Forge a campaign</span>
                      </div>
                      <Input
                        aria-label="Campaign name"
                        placeholder="Name your campaign..."
                        value={newGameName}
                        onChange={(e) => setNewGameName(e.target.value)}
                        disabled={isCreating}
                      />
                      <Button
                        className="w-full"
                        onClick={handleCreateGame}
                        disabled={isCreating || !newGameName.trim() || !playerName.trim()}
                      >
                        {isCreating ? "Forging..." : "Create & invite friends"}
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              ) : null}
              <ContentWarning />
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 w-full text-muted-foreground text-base"
                onClick={replayLobbyCoach}
              >
                <BookOpen className="size-3.5 mr-1.5" />
                How this works
              </Button>
              <LobbyPricingTeaser />
              {coachNonce > 0 ? <Onboarding key={coachNonce} onComplete={() => undefined} /> : null}
            </div>
          </DisclosureSheet>
        </section>

        <div className="mx-auto w-full max-w-xl space-y-3">
          {hasContinue && recap?.continueAdventure ? (
            <ContinueAdventureCard view={recap.continueAdventure} signedIn={signedIn} />
          ) : null}
          {hasAdventures && recap ? <StreakRecapCard recap={recap} /> : null}
          {hasAdventures ? <CampaignLibrary initialCards={initialCampaigns} /> : null}
        </div>

        <div className="mx-auto w-full max-w-xl space-y-4 py-12">
          {!hasContinue && !signedIn ? (
            <PrimaryAction href={signupRedirect("/")}>Create your free account</PrimaryAction>
          ) : null}
          {!hasContinue && signedIn ? (
            <PrimaryAction type="button" onClick={() => setTaleSheetOpen(true)}>
              Begin a tale
            </PrimaryAction>
          ) : null}
          <div className="flex flex-wrap gap-4">
            <QuietLink href="/worlds">Worlds</QuietLink>
            <QuietLink href="/pricing">Pricing</QuietLink>
          </div>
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