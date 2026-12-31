"use client"

import { placeLabel } from "@/lib/game/place-label"
import { useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { IosInstallPrompt } from "@/components/pwa/ios-install-prompt"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { LandingHero, landingTitleMotionClass } from "@/components/landing/landing-hero"
import { landingBody, landingDisplay } from "@/components/landing/landing-fonts"
import { DailyStreakChip } from "@/components/landing/daily-streak-chip"
import { CliffhangerContinueCard } from "@/components/landing/cliffhanger-continue-card"
import landingMobile from "@/components/landing/landing-mobile.module.css"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import styles from "@/components/marketing/tide-cover.module.css"
import { HarborPortrait } from "@/components/character/harbor-sprite"
import { AtlasPainting } from "@/components/game/atlas-painting"
import { canvasPosition, regionArtUrl } from "@/lib/game/world-canvas"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createGameWithEmptyPlayer, joinGameSessionEmpty } from "@/app/actions/game-actions"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import { CampaignLibrary } from "@/components/game/campaign-library"
import { AccountMenu } from "@/components/auth/account-menu"
import { ContentWarning } from "@/components/content-warning"
import { Onboarding } from "@/components/onboarding"
import { coachStorageKey } from "@/lib/game/coach-marks"
import { guestTurnCountLabel } from "@/lib/billing/guest-turn-cap"
import { FREE_DAILY_AI_TURNS, type LobbyPlanTeaserRow } from "@/lib/billing/plans"
import { ArrowRight, ChevronDown, Users, LogIn, Plus, BookOpen } from "lucide-react"
import { LobbyPricingTeaser } from "@/components/marketing/lobby-pricing-teaser"
import { SiteFooter } from "@/components/legal/site-footer"
import { TermsReacceptDialog } from "@/components/legal/terms-reaccept-dialog"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import type { LobbyRecap } from "@/app/actions/retention-actions"
import { StreakRecapCard } from "@/components/game/streak-recap-card"
import { DifficultyPicker } from "@/components/game/difficulty-picker"
import { useGameSettingsSafe } from "@/contexts/game-settings"
import type { DifficultyMode } from "@/lib/game/difficulty"
import { parseDifficultyMode } from "@/lib/game/difficulty"
import { starterScenarioById } from "@/lib/game/starter-scenarios"
import type { DailyChronicleView } from "@/lib/game/daily-chronicle"
import { PrimaryAction } from "@/components/ui/primary-action"
import { DisclosureSheet } from "@/components/ui/disclosure-sheet"
import { signupRedirect } from "@/lib/auth-return-path"
import { GuestAgeGate } from "@/components/game/guest-age-gate"

function freeAdventureLimit(result: unknown): boolean {
  if (!result || typeof result !== "object") return false
  const code = "code" in result ? String(result.code) : ""
  const tier = "tier" in result ? String(result.tier) : ""
  return code === "ADVENTURE_LIMIT" && tier === "free"
}

interface GameLobbyProps {
  libraryFailed?: boolean
  initialCampaigns: CampaignLibraryCard[]
  legalStatus: LegalAcceptanceStatus
  recap: LobbyRecap | null
  chronicle: DailyChronicleView
  signedIn: boolean
  guestReady?: boolean
  pricingTeaserPlans: LobbyPlanTeaserRow[]
  onShowTutorial?: () => void
}

export function GameLobby({
  initialCampaigns,
  libraryFailed,
  legalStatus,
  recap,
  signedIn,
  guestReady = false,
  pricingTeaserPlans,
}: GameLobbyProps) {
  const reducedMotion = useReducedMotion()
  const router = useRouter()
  const searchParams = useSearchParams()
  const gameSettings = useGameSettingsSafe()
  const [difficulty, setDifficulty] = useState<DifficultyMode>(() => gameSettings.difficulty)
  const [coachNonce, setCoachNonce] = useState(0)
  const coachId = useId()
  const coachTrigger = useRef<HTMLButtonElement>(null)
  const [campaigns, setCampaigns] = useState(initialCampaigns)
  const hasAdventures = campaigns.length > 0
  const requested = starterScenarioById(searchParams.get("scenario"))
  // Bookmarks may select an existing save or suggest a trip. They never
  // create a second campaign or force travel on the player's behalf.
  const libraryViewer = signedIn || guestReady
  const saved = libraryViewer ? campaigns.filter((card) => !card.archivedAt && card.status !== "finished") : []
  const match = requested && saved.find(card => card.scenarioId === requested.id)
  const destination = requested && !match && requested.id !== "sunken-court" ? requested.id : undefined
  const traveler = destination && saved.find(card => card.party === "solo" && card.isOwner && card.status === "playing")
  const active = match || traveler || saved[0]
  const travelQuery = destination ? `?destination=${destination}` : ""
  const hasContinue =
    !!active && !active.prologueLabel && recap?.continueAdventure?.sessionId === active.sessionId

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
  const [newGameName, setNewGameName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null)
  const [showMultiplayer, setShowMultiplayer] = useState(false)
  const [inviteCode, setInviteCode] = useState("")
  const [legalResolved, setLegalResolved] = useState(legalStatus !== "required")
  const [taleSheetOpen, setTaleSheetOpen] = useState(false)
  const signupHref = signupRedirect(requested ? `/?scenario=${requested.id}` : "/")
  const busy = isCreating || joiningSessionId !== null
  const pending = useRef(false)
  const [failure, setFailure] = useState("")
  const [failurePricing, setFailurePricing] = useState(false)
  const [guestGateOpen, setGuestGateOpen] = useState(false)
  const [guestGatePortalReady, setGuestGatePortalReady] = useState(false)

  useEffect(() => {
    setGuestGatePortalReady(true)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (guestGateOpen && !signedIn) {
      root.dataset.eldoriaOverlay = "guest-gate"
    } else {
      delete root.dataset.eldoriaOverlay
    }
    return () => {
      delete root.dataset.eldoriaOverlay
    }
  }, [guestGateOpen, signedIn])
  const errorBox = useRef<HTMLDivElement>(null)

  const reportFailure = (message: string) => {
    setFailure(message)
    requestAnimationFrame(() => errorBox.current?.focus())
  }

  useEffect(() => {
    trackFunnel("landing")
  }, [])

  const replayLobbyCoach = () => {
    try {
      localStorage.removeItem(coachStorageKey("lobby"))
    } catch {
      /* private mode */
    }
    setCoachNonce((n) => n + 1)
  }

  // Serialize all entry actions, including repeated Enter presses and touch events.
  const openTale = async (
    create: () => Promise<{ id: string } | { ok: false; code: "ADVENTURE_LIMIT"; tier: string }>,
    join = false,
    query = "",
  ) => {
    if (pending.current) return
    if (signedIn && !legalResolved) return
    if (join && !signedIn) return
    pending.current = true
    setFailure("")
    setFailurePricing(false)
    if (join) setJoiningSessionId("invite")
    else setIsCreating(true)
    try {
      const session = await create()
      if (!("id" in session)) {
        pending.current = false
        setIsCreating(false)
        setJoiningSessionId(null)
        if (signedIn && freeAdventureLimit(session)) {
          setFailurePricing(true)
          reportFailure("Free play includes 1 saved adventure.")
        } else {
          reportFailure("Couldn’t confirm your new tale. Check Saved adventures before trying again.")
        }
        return
      }
      router.push(`/game/${session.id}${query}`)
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
        reportFailure("Couldn’t confirm your new tale. Check Saved adventures before trying again.")
      }
    }
  }

  const playEldoria = (taleName = "Eldoria") =>
    openTale(
      () => createGameWithEmptyPlayer(taleName, true, false, difficulty, "sunken-court", undefined, true),
      false,
      travelQuery,
    )

  const startNewAdventure = () => {
    const taleName = newGameName.trim()
    if (!taleName) {
      reportFailure("Name your tale before starting a new adventure.")
      return
    }
    return playEldoria(taleName)
  }

  const startGuestOrSignedPlay = () => {
    if (signedIn) return void playEldoria()
    if (guestReady) return void playEldoria()
    setGuestGateOpen(true)
  }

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
      {failurePricing ? (
        <Link href="/pricing" className="mt-1 inline-flex min-h-11 items-center underline">
          See plans
        </Link>
      ) : null}
      <button type="button" onClick={() => window.location.reload()} className="min-h-11 underline">
        Reload lobby
      </button>
    </div>
  )

  const savedArea = active?.location ? canvasPosition(active.location)?.area : undefined
  // The illustrated cover has portrait and landscape fallbacks for older browsers.
  const heroAlt = "Lantern light over the harbor — Eldoria title art."
  const guestHeroMotion = landingTitleMotionClass(reducedMotion)
  const showcaseLanding = !signedIn && !active
  const coverClass = `${styles.cover}${showcaseLanding ? ` ${landingMobile.playFirstCover} ${styles.showcase}` : ""}`

  return (
    <div
      className={`${styles.page}${showcaseLanding ? ` ${landingDisplay.variable} ${landingBody.variable}` : ""}`}
      data-eldoria-lobby={signedIn ? "signed-in" : undefined}
    >
      <header className={coverClass}>
        {signedIn ? (
          <div className={styles.plate} aria-hidden="true">
            {savedArea ? (
              <Image
                data-saved-region={savedArea}
                src={regionArtUrl(savedArea)}
                alt=""
                className={styles.savedSceneArt}
                fill
                unoptimized
                loading="lazy"
                fetchPriority="high"
              />
            ) : (
              <AtlasPainting className={styles.savedSceneArt} />
            )}
          </div>
        ) : (
          <LandingHero
            alt={heroAlt}
            plateClassName={styles.plate}
            landmarkClassName={styles.landmark}
          />
        )}
        <div className={styles.masthead}>
          <h1 className={`${styles.brand} ${!signedIn ? guestHeroMotion : ""}`}>Eldoria</h1>
          <nav className={styles.navigation} aria-label="Explore">
            {recap && recap.streak > 0 ? (
              <DailyStreakChip streak={recap.streak} continuesToday={recap.continuesToday} />
            ) : null}
            <Link href="/worlds">Worlds</Link>
            <Link href="/guides">Guides</Link>
            <Link href="/pricing">Pricing</Link>
            <AccountMenu />
          </nav>
        </div>
        <div className={styles.opening}>
          {active ? (
            <>
              <p className={styles.overline}>Your adventure</p>
              <h2 className={`${styles.title} ${styles.resume}`}>{active.name}</h2>
              <div className={active.traveler ? styles.returning : undefined}>
                {active.traveler && (
                  <div className={styles.medallion} aria-hidden="true">
                    <HarborPortrait {...active.traveler} width={88} />
                  </div>
                )}
                <div>
                  <p className={styles.summary}>
                    {active.characterName ?? "Hero in progress"} · {placeLabel(active.location)}
                  </p>
                  <p className={styles.fine}>
                    {active.prologueLabel ??
                      `${active.turnCount} ${active.turnCount === 1 ? "turn" : "turns"} · ${active.lastPlayedLabel}`}
                  </p>
                </div>
              </div>
              {active.characterName && active.voyageLead && (
                <p className={styles.lead}>{active.voyageLead}</p>
              )}
            </>
          ) : (
            <>
              <p className={styles.overline}>A living fantasy RPG</p>
              <h2 className={`${styles.title} ${guestHeroMotion}`}>
                One world. <em>Your story.</em>
              </h2>
              <p className={styles.summary}>
                Choose a hero and take the first choice. Start at the Harbor Docks, the Tide Observatory, the Moon Garden, or the Lantern and Lark.
              </p>
            </>
          )}
          {hasContinue && recap?.continueAdventure?.returnLine ? (
            <CliffhangerContinueCard
              line={recap.continueAdventure.returnLine}
              href={`/game/${recap.continueAdventure.sessionId}${traveler ? travelQuery : ""}`}
            />
          ) : null}
          <div className={styles.actions}>
            {active ? (
              <a className="w-full sm:w-auto" href={`/game/${active.sessionId}${traveler ? travelQuery : ""}`}>
                Continue<ArrowRight size={18} aria-hidden />
              </a>
            ) : signedIn && libraryFailed ? (
              <PrimaryAction onClick={() => router.refresh()}>Reload saved adventures</PrimaryAction>
            ) : signedIn ? (
              <Link
                href="/"
                aria-disabled={busy || !legalResolved || undefined}
                className={busy || !legalResolved ? "pointer-events-none opacity-50" : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  if (busy || !legalResolved) return
                  void playEldoria(newGameName.trim() || "Eldoria")
                }}
              >
                {isCreating ? "Opening your tale…" : "Play Eldoria"}
                <ArrowRight size={18} aria-hidden />
              </Link>
            ) : (
              <Link
                href="/"
                aria-disabled={busy || undefined}
                className={busy ? "pointer-events-none opacity-50" : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  if (busy) return
                  startGuestOrSignedPlay()
                }}
              >
                {isCreating ? "Opening your tale…" : "Play Eldoria"}
                <ArrowRight size={18} aria-hidden />
              </Link>
            )}
            {signedIn && active ? (
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[16rem]">
                <label htmlFor="new-adventure-name" className="text-sm text-[color:var(--ivory,#fff0cf)]">
                  Tale name
                </label>
                <Input
                  id="new-adventure-name"
                  aria-label="Tale name"
                  maxLength={80}
                  placeholder="Name your tale…"
                  value={newGameName}
                  disabled={busy || !legalResolved}
                  onChange={(event) => setNewGameName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void startNewAdventure()
                  }}
                  className="min-h-11 text-base"
                />
                <PrimaryAction disabled={busy || !legalResolved} onClick={() => void startNewAdventure()}>
                  {isCreating ? "Opening your tale…" : "New adventure"}
                  <ArrowRight size={18} aria-hidden />
                </PrimaryAction>
              </div>
            ) : signedIn && !libraryFailed ? (
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[16rem]">
                <label htmlFor="new-adventure-name" className="sr-only">
                  Tale name
                </label>
                <Input
                  id="new-adventure-name"
                  aria-label="Tale name"
                  maxLength={80}
                  placeholder="Name your tale…"
                  value={newGameName}
                  disabled={busy || !legalResolved}
                  onChange={(event) => setNewGameName(event.target.value)}
                  className="min-h-11 text-base"
                />
              </div>
            ) : null}
            <div className="mt-3 flex w-full justify-center sm:justify-start">
            <DisclosureSheet
              trigger={<>{hasAdventures ? "Saved adventures & options" : "Options"}<ChevronDown size={16} aria-hidden /></>}
              title="More options"
              open={taleSheetOpen}
              onOpenChange={setTaleSheetOpen}
            >
              <div className={`mx-auto max-w-3xl space-y-5 px-3 pt-2 ${signedIn ? styles.adventureFolio : ""}`}>
                <ContentWarning />
                {failureNotice}
                <p className="text-sm leading-relaxed">
                  Type what you want to say or do. Open Map in your adventure to travel with the same hero.
                  The narrator starts at PG-13. Eligible adults can change their preferences after age confirmation.
                </p>
                <div className="space-y-3">
                  {hasContinue && recap ? <StreakRecapCard recap={recap} /> : null}
                  {hasAdventures ? (
                    <CampaignLibrary initialCards={campaigns} onCardsChange={setCampaigns} />
                  ) : null}
                </div>
                {signedIn && (
                  <>
                    {!active && (
                      <DifficultyPicker
                        variant="pills"
                        value={difficulty}
                        onChange={(mode) => {
                          setDifficulty(mode)
                          gameSettings.setDifficulty(mode)
                        }}
                      />
                    )}
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        className="min-h-11 rounded-md border border-border px-3 text-base"
                        aria-expanded={showMultiplayer}
                        onClick={() => setShowMultiplayer((open) => !open)}
                      >
                        <Users className="mr-2 inline size-4" />
                        {showMultiplayer ? "Hide party options" : "Join or host a party"}
                      </button>
                    </div>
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
                              <span className="text-base font-medium">Host a party</span>
                            </div>
                            <Input
                              aria-label="Party name"
                              maxLength={100}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") void handleCreateGame()
                              }}
                              placeholder="Name your party…"
                              value={newGameName}
                              onChange={(e) => setNewGameName(e.target.value)}
                              disabled={busy || !legalResolved}
                            />
                            <Button
                              className="w-full"
                              onClick={handleCreateGame}
                              disabled={busy || !legalResolved || !newGameName.trim()}
                            >
                              {isCreating ? "Creating party…" : "Create & invite friends"}
                            </Button>
                          </CardContent>
                        </Card>
                      </div>
                    ) : null}
                    <IosInstallPrompt />
                  </>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 w-full text-muted-foreground text-base"
                  ref={coachTrigger}
                  aria-expanded={coachNonce > 0}
                  aria-controls={coachNonce > 0 ? coachId : undefined}
                  onClick={replayLobbyCoach}
                >
                  <BookOpen className="size-3.5 mr-1.5" aria-hidden />
                  How this works
                </Button>
                {coachNonce > 0 ? (
                  <Onboarding
                    key={coachNonce}
                    id={coachId}
                    onComplete={() => {
                      setCoachNonce(0)
                      coachTrigger.current?.focus()
                    }}
                  />
                ) : null}
                <LobbyPricingTeaser plans={pricingTeaserPlans} />
              </div>
            </DisclosureSheet>
            </div>
          </div>
          {!active && !signedIn && (
            <p className={styles.mobileGuestNote}>Free · 4 guest turns · no download</p>
          )}
          {!active && (
            <p className={styles.keyword}>
              Eldoria Realms is a free AI fantasy RPG in your browser. Choose a hero, make a choice, roll the dice, and keep a story that remembers you. No download.
            </p>
          )}
          {!active && !signedIn && (
            <p className={styles.fine}>
              Guests get {guestTurnCountLabel()} after a quick 13+ confirmation. A free account gets {FREE_DAILY_AI_TURNS} turns a day and keeps the tale.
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
      {guestGatePortalReady && guestGateOpen && !signedIn
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex flex-col justify-end bg-background/80 sm:items-center sm:justify-center sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Before you play"
            >
              <div className="w-full pb-[max(0px,var(--eldoria-cookie-banner-height,0px))] sm:max-w-md sm:pb-0">
                <GuestAgeGate
                  difficulty={difficulty}
                  onContinue={async (sessionId, playTicket) => {
                    setGuestGateOpen(false)
                    const url = new URL(`/game/${sessionId}`, window.location.origin)
                    url.searchParams.set("guest_play", playTicket)
                    if (travelQuery.startsWith("?")) {
                      for (const [key, value] of new URLSearchParams(travelQuery.slice(1))) {
                        url.searchParams.set(key, value)
                      }
                    }
                    window.location.assign(`${url.pathname}${url.search}`)
                  }}
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
