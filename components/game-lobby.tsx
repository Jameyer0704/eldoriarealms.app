"use client"

import { useEffect, useRef, useState } from "react"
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
import {
  CUSTOM_SETTINGS,
  type CustomCompanionId,
  type CustomSettingId,
} from "@/lib/game/custom-world"
import { CampaignLibrary } from "@/components/game/campaign-library"
import { CustomWorldBuilder } from "@/components/game/custom-world-builder"
import { AccountMenu } from "@/components/auth/account-menu"
import { ContentWarning } from "@/components/content-warning"
import { Onboarding } from "@/components/onboarding"
import { coachStorageKey } from "@/lib/game/coach-marks"
import { FREE_DAILY_AI_TURNS } from "@/lib/billing/plans"
import { Users, LogIn, Plus, BookOpen } from "lucide-react"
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
  libraryFailed?: boolean
  initialCampaigns: CampaignLibraryCard[]
  legalStatus: LegalAcceptanceStatus
  recap: LobbyRecap | null
  chronicle: DailyChronicleView
  signedIn: boolean
  onShowTutorial?: () => void
}

export function GameLobby({
  initialCampaigns,
  libraryFailed,
  legalStatus,
  recap,
  chronicle,
  signedIn,
}: GameLobbyProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const gameSettings = useGameSettingsSafe()
  const [difficulty, setDifficulty] = useState<DifficultyMode>(() => gameSettings.difficulty)
  const [coachNonce, setCoachNonce] = useState(0)
  const [campaigns, setCampaigns] = useState(initialCampaigns)
  const hasAdventures = campaigns.length > 0
  const active = signedIn
    ? campaigns.find((card) => !card.archivedAt && card.status !== "finished")
    : undefined
  const hasContinue =
    active && !active.prologueLabel && recap?.continueAdventure?.sessionId === active.sessionId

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
  const [newGameName, setNewGameName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null)
  const [showMultiplayer, setShowMultiplayer] = useState(false)
  const [inviteCode, setInviteCode] = useState("")
  const [legalResolved, setLegalResolved] = useState(legalStatus !== "required")
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null)
  const [taleSheetOpen, setTaleSheetOpen] = useState(false)
  const selected = starterScenarioById(selectedScenarioId)
  const signupHref = signupRedirect(selected ? `/?scenario=${selected.id}` : "/")
  const busy = isCreating || joiningSessionId !== null
  const pending = useRef(false)
  const [failure, setFailure] = useState("")
  const errorBox = useRef<HTMLDivElement>(null)

  const reportFailure = (message: string) => {
    setFailure(message)
    requestAnimationFrame(() => errorBox.current?.focus())
  }

  useEffect(() => {
    trackFunnel("landing")
  }, [])

  useEffect(() => {
    const fromUrl = starterScenarioById(searchParams.get("scenario"))
    if (!fromUrl || !legalResolved) return
    setSelectedScenarioId(fromUrl.id)
    setTaleSheetOpen(true)
  }, [searchParams, legalResolved])

  const replayLobbyCoach = () => {
    try {
      localStorage.removeItem(coachStorageKey("lobby"))
    } catch {
      /* private mode */
    }
    setCoachNonce((n) => n + 1)
  }

  // Serialize all entry actions, including repeated Enter presses and touch events.
  const openTale = async (create: () => Promise<{ id: string }>, join = false) => {
    if (pending.current || !signedIn || !legalResolved) return
    pending.current = true
    setFailure("")
    if (join) setJoiningSessionId("invite")
    else setIsCreating(true)
    try {
      const session = await create()
      router.push(`/game/${session.id}`)
    } catch (error) {
      pending.current = false
      setIsCreating(false)
      setJoiningSessionId(null)
      if (error instanceof Error && error.message === "FICTION_LIMIT") {
        reportFailure("That hook can’t start a story. Edit it and try again.")
      } else if (join) {
        reportFailure(
          "Couldn’t join the party. Check the code or ask the host for a fresh invite link.",
        )
      } else {
        reportFailure("Couldn’t confirm your new tale. Check My Adventures before trying again.")
      }
    }
  }

  const startChronicle = (view: DailyChronicleView) =>
    openTale(() =>
      createGameWithEmptyPlayer(
        view.title,
        true,
        false,
        difficulty,
        undefined,
        chronicleSeed(view),
      ),
    )

  const startCustomWorld = (seed: {
    settingId: CustomSettingId
    companionId: CustomCompanionId
    premise: string
  }) => {
    const setting = CUSTOM_SETTINGS.find((s) => s.id === seed.settingId)
    return openTale(() =>
      createGameWithEmptyPlayer(
        setting?.label ?? "Custom World",
        true,
        false,
        difficulty,
        undefined,
        seed,
      ),
    )
  }

  const selectPreviewScenario = (id: string) => {
    const scenario = starterScenarioById(id)
    if (!scenario) return
    setSelectedScenarioId(scenario.id)
    setTaleSheetOpen(true)
  }

  const startSolo = (scenarioId?: string) => {
    const scenario = starterScenarioById(scenarioId)
    if (!signedIn) {
      router.push(signupRedirect(scenario ? `/?scenario=${scenario.id}` : "/"))
      return
    }
    return openTale(() =>
      createGameWithEmptyPlayer(
        scenario?.title ?? "Solo Adventure",
        true,
        false,
        difficulty,
        scenario?.id,
      ),
    )
  }

  const startTideglass = () =>
    openTale(() =>
      createGameWithEmptyPlayer(
        "Tideglass · The Sunken Court",
        true,
        false,
        difficulty,
        "sunken-court",
        undefined,
        true,
      ),
    )

  const handleCreateGame = () => {
    if (!newGameName.trim()) return
    return openTale(() => createGameWithEmptyPlayer(newGameName.trim(), false, false, difficulty))
  }

  const handleJoinWithCode = () => {
    const code = inviteCode.trim()
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(code)) {
      reportFailure("Enter the full party code. If you have an invite link, open it directly.")
      return
    }
    return openTale(async () => {
      await joinGameSessionEmpty(code)
      return { id: code }
    }, true)
  }

  const heroAlt = "A woman in a violet cloak faces a moonlit floating castle."
  const heroCommon = { alt: heroAlt, sizes: "100vw" }
  const {
    props: { srcSet: heroDesktop },
  } = getImageProps({
    ...heroCommon,
    width: 1280,
    height: 720,
    quality: 75,
    src: "/images/hero-desktop-16x9.jpg",
  })
  const {
    props: heroImg,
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
      <header className="relative h-[85dvh] min-h-[36rem] w-full overflow-hidden bg-background md:h-[min(78dvh,56.25vw)]">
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
          {active ? (
            <>
              <div className="space-y-1">
                <p className="font-display text-2xl text-primary line-clamp-2 break-words">
                  {active.name}
                </p>
                <p className="truncate">
                  {active.characterName ?? "Hero in progress"} · {active.location}
                </p>
                <p className="text-sm text-foreground/85">
                  {active.prologueLabel ??
                    `${active.turnCount} ${active.turnCount === 1 ? "turn" : "turns"} · ${active.lastPlayedLabel}`}
                </p>
                {active.characterName && active.voyageLead && (
                  <p className="text-sm text-foreground/95 leading-snug">{active.voyageLead}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-5">
                <PrimaryAction href={`/game/${active.sessionId}`}>
                  {!active.characterName
                    ? "Finish your hero"
                    : active.status === "waiting"
                      ? "Return to party"
                      : "Resume adventure"}
                </PrimaryAction>
                <button
                  type="button"
                  className="min-h-11 text-base"
                  onClick={() => setTaleSheetOpen(true)}
                >
                  Begin a tale
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="max-w-md text-lg text-foreground/90">
                Choose a realm, shape your hero and decide what happens next.
              </p>
              <div className="flex flex-wrap items-center gap-x-5">
                {signedIn ? (
                  <PrimaryAction type="button" onClick={() => setTaleSheetOpen(true)}>
                    Begin a tale
                  </PrimaryAction>
                ) : (
                  <PrimaryAction href={signupHref}>Create your free account</PrimaryAction>
                )}
                <a
                  className="inline-flex min-h-11 items-center underline underline-offset-4"
                  href="#sample-turn"
                >
                  Try a sample turn
                </a>
              </div>
              <button
                type="button"
                onClick={() => selectPreviewScenario("sunken-court")}
                className="inline-flex min-h-11 items-center gap-2 text-left text-base text-amber-200 underline underline-offset-4"
              >
                <BookOpen size={18} aria-hidden /> Explore Tideglass
              </button>
              <p className="text-base text-foreground/80">
                {FREE_DAILY_AI_TURNS} free turns daily. A free account keeps your tale.
              </p>
            </>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full min-w-0 max-w-5xl overflow-x-hidden px-4 pb-[max(6.5rem,calc(5.5rem+env(safe-area-inset-bottom)))]">
        {libraryFailed && (
          <div role="alert" className="mx-auto max-w-xl rounded-xl border border-primary/40 p-4">
            We couldn’t load your saved adventures.
            <button
              type="button"
              className="ml-2 min-h-11 underline"
              onClick={() => router.refresh()}
            >
              Try again
            </button>
          </div>
        )}
        <div className="mx-auto w-full max-w-xl space-y-3">
          {hasContinue && recap?.continueAdventure && active.characterName ? (
            <ContinueAdventureCard view={recap.continueAdventure} signedIn={signedIn} />
          ) : null}
          {hasContinue && recap ? <StreakRecapCard recap={recap} /> : null}
          {hasAdventures ? (
            <CampaignLibrary initialCards={campaigns} onCardsChange={setCampaigns} />
          ) : null}
        </div>
        <section
          aria-labelledby="start-adventure-heading"
          className="mx-auto w-full max-w-xl min-w-0 space-y-4 py-6"
        >
          <h2 id="start-adventure-heading" className="font-display text-3xl text-foreground">
            Start a tale
          </h2>
          <p className="text-base text-muted-foreground">
            Pick a world first. You’ll name your hero on the next screen.
          </p>
          <DisclosureSheet
            trigger="Choose a tale"
            title="Choose a tale"
            open={taleSheetOpen}
            onOpenChange={(open) => {
              setTaleSheetOpen(open)
              if (!open && searchParams.has("scenario")) {
                const url = new URL(window.location.href)
                url.searchParams.delete("scenario")
                window.history.replaceState(null, "", url)
              }
            }}
          >
            <div className="mx-auto max-w-3xl space-y-5 px-3 pt-2">
              <ContentWarning />
              {failure && (
                <div
                  role="alert"
                  tabIndex={-1}
                  ref={errorBox}
                  className="rounded-xl border border-destructive p-3"
                >
                  <p>{failure}</p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="min-h-11 underline"
                  >
                    Reload lobby
                  </button>
                </div>
              )}
              {(!selected || selected.id === "sunken-court") && (
                <section className="space-y-3 rounded-2xl border border-amber-200/40 bg-gradient-to-br from-indigo-950 via-slate-950 to-teal-950 p-5 text-stone-100">
                  <p className="text-xs uppercase tracking-[0.18em] text-amber-200">
                    Sunken Court · Solo prologue
                  </p>
                  <h3 className="font-display text-3xl">Tideglass</h3>
                  <p>Twelve names are vanishing from the ferry register. Yours is next.</p>
                  <p className="text-sm text-stone-300">
                    Name your hero, then choose who gets the register. Four decisions take you to dawn.
                    Enter court or stay on the quay to follow the drowned bell and solve the Salt Archive.
                  </p>
                  <p className="text-sm text-teal-100">
                    Autosaves after each choice · Optional romance · No AI turns until court
                  </p>
                  {signedIn ? (
                    <PrimaryAction disabled={busy} onClick={() => void startTideglass()}>
                      {isCreating ? "Opening your tale…" : "Begin Tideglass"}
                    </PrimaryAction>
                  ) : (
                    <PrimaryAction href={signupRedirect("/?scenario=sunken-court")}>
                      Sign up for Tideglass
                    </PrimaryAction>
                  )}
                </section>
              )}
              <div className="space-y-3 rounded-2xl border border-primary/35 bg-card p-4">
                <p className="eyebrow">
                  {selected ? "Selected realm · Direct start" : "Solo adventure"}
                </p>
                <h3 className="font-display text-2xl text-primary">
                  {selected?.title ?? "Rivervale"}
                </h3>
                <p className="text-base">
                  {selected?.tagline ??
                    "Start at the tavern and let your first choice set the course."}
                </p>
                {signedIn ? (
                  <>
                    <DifficultyPicker
                      variant="pills"
                      value={difficulty}
                      onChange={(mode) => {
                        setDifficulty(mode)
                        gameSettings.setDifficulty(mode)
                      }}
                    />
                    <PrimaryAction disabled={busy} onClick={() => void startSolo(selected?.id)}>
                      {isCreating ? "Opening your tale…" : "Choose your hero"}
                    </PrimaryAction>
                  </>
                ) : (
                  <PrimaryAction href={signupHref}>Sign up to play</PrimaryAction>
                )}
              </div>
              {signedIn && (
                <>
                  <DailyChronicleCard
                    view={chronicle}
                    disabled={busy}
                    onPlay={(view) => {
                      void startChronicle(view)
                    }}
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
                      disabled={busy}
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
                              disabled={busy}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") void handleJoinWithCode()
                              }}
                              placeholder="Paste invite code..."
                              value={inviteCode}
                              onChange={(e) => setInviteCode(e.target.value)}
                              className="flex-1"
                              autoComplete="off"
                            />
                            <Button
                              onClick={handleJoinWithCode}
                              disabled={busy || !inviteCode.trim()}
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
                            maxLength={100}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void handleCreateGame()
                            }}
                            placeholder="Name your campaign..."
                            value={newGameName}
                            onChange={(e) => setNewGameName(e.target.value)}
                            disabled={busy}
                          />
                          <Button
                            className="w-full"
                            onClick={handleCreateGame}
                            disabled={busy || !newGameName.trim()}
                          >
                            {isCreating ? "Forging..." : "Create & invite friends"}
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  ) : null}
                  <IosInstallPrompt />
                </>
              )}
              <ScenarioGallery
                selectedId={selectedScenarioId}
                onSelect={setSelectedScenarioId}
                onPlay={(id) => void startSolo(id)}
                disabled={busy}
                onClearSelection={() => setSelectedScenarioId(null)}
              />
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

        <section
          id="sample-turn"
          aria-label="Sample turn"
          className="mx-auto w-full max-w-xl scroll-mt-4"
        >
          <SampleTurnPreview onSelectScenario={selectPreviewScenario} />
        </section>
        <HomeExpanse
          playHref={(scenarioId) =>
            signedIn ? `/?scenario=${scenarioId}` : signupRedirect(`/?scenario=${scenarioId}`)
          }
        />
        <div className="mx-auto w-full max-w-xl space-y-4 py-12">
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
