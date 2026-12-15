"use client"

import { useEffect, useRef, useState } from "react"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { IosInstallPrompt } from "@/components/pwa/ios-install-prompt"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { getImageProps } from "next/image"
import styles from "@/components/marketing/tide-cover.module.css"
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
import { ArrowRight, ChevronDown, Users, LogIn, Plus, BookOpen } from "lucide-react"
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
  const [focusedIntro, setFocusedIntro] = useState(false)
  const selectedHeading = useRef<HTMLHeadingElement>(null)
  const selected = starterScenarioById(selectedScenarioId)
  // Authentication returns to the same cover. A saved Tideglass story takes
  // precedence over starting a duplicate when someone signs in to continue.
  const tideEntry = signedIn && searchParams.get("scenario") === "sunken-court" &&
    (!active || !!active.voyageLead || !!active.prologueLabel)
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
    if (!fromUrl || !legalResolved || tideEntry) return
    setFocusedIntro(fromUrl.id === "sunken-court")
    setSelectedScenarioId(fromUrl.id)
    setTaleSheetOpen(true)
  }, [searchParams, legalResolved, tideEntry])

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
    setFocusedIntro(false)
    setTaleSheetOpen(true)
    requestAnimationFrame(() => selectedHeading.current?.focus())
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

  const failureNotice = failure && (
    <div role="alert" tabIndex={-1} ref={errorBox} className="mt-4 rounded-xl border border-destructive p-3">
      <p>{failure}</p>
      <button type="button" onClick={() => window.location.reload()} className="min-h-11 underline">
        Reload lobby
      </button>
    </div>
  )

  // The illustrated cover has portrait and landscape fallbacks for older browsers.
  const heroAlt = "A moonlit castle rises above sailboats and lanterns in the bay."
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
    <div className={styles.page}>
      <header className={styles.cover}>
        <picture className={styles.plate}>
          <source media="(max-width: 640px)" type="image/webp" srcSet="/tidebound-small.webp" />
          <source type="image/webp" srcSet="/tidebound.webp" />
          <source media="(min-width: 768px)" srcSet={heroDesktop} />
          <img
            {...heroImg}
            alt={heroAlt}
            sizes="100vw"
            fetchPriority="high"
            className={styles.landmark}
          />
        </picture>
        <div className={styles.masthead}>
          <h1 className={styles.brand}>Eldoria</h1>
          <nav className={styles.navigation} aria-label="Explore">
            <Link href="/worlds">Worlds</Link>
            <Link href="/pricing">Pricing</Link>
            <AccountMenu />
          </nav>
        </div>
        <div className={styles.opening}>
          {active ? (
            <>
              <p className={styles.overline}>Your adventure</p>
              <h2 className={`${styles.title} ${styles.resume}`}>{active.name}</h2>
              <p className={styles.summary}>
                {active.characterName ?? "Hero in progress"} · {active.location}
              </p>
              <p className={styles.fine}>
                {active.prologueLabel ??
                  `${active.turnCount} ${active.turnCount === 1 ? "turn" : "turns"} · ${active.lastPlayedLabel}`}
              </p>
              {active.characterName && active.voyageLead && (
                <p className={styles.lead}>{active.voyageLead}</p>
              )}
            </>
          ) : (
            <>
              <p className={styles.overline}>{tideEntry ? "Tideglass · The Sunken Court" : "A living fantasy RPG"}</p>
              <h2 className={styles.title}>
                {tideEntry ? <>The ferry <em>is waiting.</em></> : <>Where will your <em>story begin?</em></>}
              </h2>
              <p className={styles.summary}>
                {tideEntry
                  ? "Name your hero, then type your first move for the AI narrator. Open Quest & map anytime for a guided story."
                  : "Explore a realm, build your own world, or meet someone at the tavern. Type your next move in your own words."}
              </p>
            </>
          )}
          <div className={styles.actions}>
            {!active && !tideEntry && !libraryFailed && (signedIn ?
              <PrimaryAction disabled={busy || !legalResolved} onClick={() => setTaleSheetOpen(true)}>
                Begin a tale<ArrowRight size={18} aria-hidden />
              </PrimaryAction> :
              <PrimaryAction href={signupRedirect("/")}>Create your free account</PrimaryAction>
            )}
            {active ? (
              <a className="w-full sm:w-auto" href={`/game/${active.sessionId}`}>
                Continue<ArrowRight size={18} aria-hidden />
              </a>
            ) : signedIn && libraryFailed ? (
              <PrimaryAction onClick={() => router.refresh()}>Reload saved adventures</PrimaryAction>
            ) : signedIn ? (
              <PrimaryAction disabled={busy || !legalResolved} onClick={() => void startTideglass()}>
                {isCreating ? "Opening your tale…" : tideEntry ? "Begin Tideglass" : "Play Tideglass"}<ArrowRight size={18} aria-hidden />
              </PrimaryAction>
            ) : (
              <PrimaryAction href={signupRedirect("/?scenario=sunken-court")}>
                Play Tideglass<ArrowRight size={18} aria-hidden />
              </PrimaryAction>
            )}
            <DisclosureSheet
              trigger={<>{signedIn ? active ? "My adventures & new tale" : "Choose a world" : "More options"}<ChevronDown size={16} aria-hidden /></>}
              title={focusedIntro ? "Tideglass" : "More options"}
              open={taleSheetOpen}
              onOpenChange={(open) => {
                setFocusedIntro(false)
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
                {failureNotice}
                {(focusedIntro || ((active || libraryFailed) && (!selected || selected.id === "sunken-court"))) && (
                  <section className={styles.prologue}>
                    <p className="text-xs uppercase tracking-[0.18em] text-amber-200">
                      Tideglass · Solo adventure
                    </p>
                    <h3 className="font-display text-3xl">The Sunken Court</h3>
                    <p>Twelve names are vanishing from the ferry register. Yours is next.</p>
                    <p className="text-stone-200">
                      Type any action from the first turn. Help Ysra sail, investigate a forgery with Orren,
                      or head straight to the tavern. Quest &amp; map offers a guided route that uses no AI turns.
                    </p>
                    <p className="text-sm text-teal-100">
                      The AI narrator starts at PG-13. Eligible players can opt into a different mode
                      after confirming their age on their account.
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
                {focusedIntro ? (
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center gap-2 text-muted-foreground"
                    onClick={() => {
                      setFocusedIntro(false)
                      requestAnimationFrame(() => selectedHeading.current?.focus())
                    }}
                  >
                    More options<ChevronDown size={16} aria-hidden />
                  </button>
                ) : (
                  <>
                    <div className={`mx-auto w-full space-y-3 ${hasAdventures ? "mb-10 max-w-3xl" : "max-w-xl"}`}>
                      {hasContinue && recap?.continueAdventure && active.characterName ? (
                        <ContinueAdventureCard view={recap.continueAdventure} signedIn={signedIn} />
                      ) : null}
                      {hasContinue && recap ? <StreakRecapCard recap={recap} /> : null}
                      {hasAdventures ? (
                        <CampaignLibrary initialCards={campaigns} onCardsChange={setCampaigns} />
                      ) : null}
                    </div>
                    <details className={styles.extras}>
                      <summary>Try a sample turn</summary>
                      <section id="sample-turn" aria-label="Sample turn">
                        <SampleTurnPreview onSelectScenario={selectPreviewScenario} />
                      </section>
                    </details>
                    <div className="space-y-3 rounded-2xl border border-primary/35 bg-card p-4">
                      <p className="eyebrow">
                        {selected ? "Selected realm · Direct start" : "Solo adventure"}
                      </p>
                      <h3 ref={selectedHeading} tabIndex={-1} className="font-display text-2xl text-primary">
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
                      onSelect={selectPreviewScenario}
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
                    <details className={styles.extras}>
                      <summary>Browse the atlas</summary>
                      <HomeExpanse
                        playHref={(scenarioId) =>
                          signedIn ? `/?scenario=${scenarioId}` : signupRedirect(`/?scenario=${scenarioId}`)
                        }
                      />
                    </details>
                  </>
                )}
              </div>
            </DisclosureSheet>
          </div>
          {!active && !signedIn && (
            <p className={styles.fine}>
              {FREE_DAILY_AI_TURNS} free turns daily. A free account keeps your tale.
            </p>
          )}
          {!taleSheetOpen && failureNotice}
          {libraryFailed && !taleSheetOpen && (
            <p className={styles.fine} role="alert">
              We couldn’t load your saved adventures. Reload to check for a saved story before starting another.
            </p>
          )}
          {!active && signedIn && !taleSheetOpen && (
            <div className="mt-4 max-w-md text-left">
              <ContentWarning />
            </div>
          )}
        </div>
      </header>

      <main className="relative mx-auto w-full min-w-0 max-w-5xl px-4 pb-[max(6.5rem,calc(5.5rem+env(safe-area-inset-bottom)))]">
        <SiteFooter />
      </main>

      <TermsReacceptDialog
        open={legalStatus === "required" && !legalResolved}
        onResolved={() => setLegalResolved(true)}
      />
    </div>
  )
}
