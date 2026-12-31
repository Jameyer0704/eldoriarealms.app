"use client"

import Link from "next/link"
import type { GameSession, Player } from "@/lib/types"
import { characterMetaFromConditions } from "@/lib/game/character-meta"
import { CharacterCreator } from "./character-creator"
import { CreatorHelpLabels, OnboardingHost } from "@/components/game/onboarding"
import { WaitingRoom } from "./waiting-room"
import { Tideglass } from "./game/tideglass"
import { isTideComplete, readTide, type TideSave } from "@/lib/game/tideglass"
import { getSessionStoryMemory, resumeGameSession } from "@/app/actions/game-actions"
import { chooseTide } from "@/app/actions/tideglass-actions"
import { GameBoard } from "./game-board"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { starterScenarioById } from "@/lib/game/starter-scenarios"
import { useCallback, useEffect, useRef, useState } from "react"
import { GuestSavePrompt } from "@/components/game/guest-save-prompt"
import { readGuestTurnUsage } from "@/app/actions/guest-actions"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { optimisticGuestTurnsUsed } from "@/lib/game/guest-turn-meter"
import { useSearchParams } from "next/navigation"

async function readSavedTide(sessionId: string) {
  const memory = await getSessionStoryMemory(sessionId)
  return readTide(memory?.tideglass)
}

function enterCourt() {
  window.location.reload()
}

interface GameRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
  isGuest?: boolean
  canPublishShareMoment?: boolean
  playStreak?: number
  usPurchasesAllowed?: boolean
  exploreScenesByLocationId?: Record<string, ExploreScene>
}

export function GameRoom({
  session,
  currentPlayer,
  allPlayers,
  isGuest = false,
  canPublishShareMoment = false,
  playStreak = 0,
  usPurchasesAllowed = true,
  exploreScenesByLocationId,
}: GameRoomProps) {
  const [created, setCreated] = useState<Player | null>(null)
  const destination = starterScenarioById(useSearchParams().get("destination"))
  const [screen, setScreen] = useState<{ session: string; quest: boolean; save: TideSave; draft?: string }>()
  const [guestTurnsUsed, setGuestTurnsUsed] = useState(0)
  const [guestPromptDismissed, setGuestPromptDismissed] = useState(false)
  const [guestCapRefused, setGuestCapRefused] = useState(false)

  const refreshGuestTurns = useCallback(() => {
    if (!isGuest) return
    void readGuestTurnUsage()
      .then((used) => {
        setGuestTurnsUsed(used)
        if (used >= GUEST_TURN_CAP) setGuestPromptDismissed(false)
      })
      .catch(() => undefined)
  }, [isGuest])

  const bumpGuestTurns = useCallback(() => {
    if (!isGuest) return
    setGuestTurnsUsed((used) => optimisticGuestTurnsUsed(used))
  }, [isGuest])

  useEffect(() => {
    refreshGuestTurns()
  }, [refreshGuestTurns, session.id])
  const saved =
    created?.id === currentPlayer.id && created.session_id === session.id ? created : null
  const player = currentPlayer.character_name ? currentPlayer : saved
  const memory = session.story_memory
  const active = screen?.session === session.id ? screen : undefined
  const tide = readTide(active?.save ?? memory?.tideglass)
  const authored =
    memory?.starterScenarioId === "sunken-court" &&
    session.max_players === 1 &&
    memory.tideglass != null
  if (authored && (!tide || !isTideComplete(tide))) {
    if (
      !tide ||
      memory.archivedAt ||
      session.status === "finished" ||
      session.status === "paused"
    ) {
      return (
        <SavedTaleGate
          key={session.id}
          sessionId={session.id}
          reason={!tide ? "unreadable" : memory.archivedAt ? "archived" : session.status}
          taleName={session.name}
          heroName={player?.character_name}
        />
      )
    }
  }
  if (!player) {
    const scenarioId = session.story_memory?.starterScenarioId
    return (
      <>
        <CreatorHelpLabels />
        <CharacterCreator
          key={session.id}
          sessionId={session.id}
          tideglassOpening={authored && tide?.moves.length === 0}
          recommendedId={
            typeof scenarioId === "string" ? starterScenarioById(scenarioId)?.archetypeId : undefined
          }
          onComplete={setCreated}
        />
      </>
    )
  }

  // The server props can still contain the empty seat until the next refresh.
  const party = allPlayers.map((seat) => (seat.id === player.id ? player : seat))

  // Show waiting room if game hasn't started
  if (session.status === "waiting") {
    return <WaitingRoom session={session} currentPlayer={player} allPlayers={party} />
  }

  // Start in the full narrator. Existing unfinished quests reopen at their saved
  // decision until the player takes a free turn. Neither view spends a turn.
  const openHarbor = authored && tide && !isTideComplete(tide) ? tide : undefined
  const inQuest = active?.quest ?? (!destination && !!openHarbor && !memory?.lastTurn &&
    (openHarbor.moves.length > 0 || !!openHarbor.outing))
  if (openHarbor && inQuest) {
    const meta = characterMetaFromConditions(player.conditions)
    return (
      <Tideglass
        key={session.id}
        initial={openHarbor}
        onNarrate={(save, draft) => setScreen({
          session: session.id, quest: false, save,
          draft: draft && active?.draft && draft !== active.draft
            ? active.draft + "\n" + draft : draft ?? active?.draft,
        })}
        hero={player.character_name ?? "Hero"}
        look={meta?.harborLook}
        ancestry={meta?.appearance?.lineage}
        onChoose={(step, action) => chooseTide({ sessionId: session.id, step, action })}
        sessionId={session.id}
        readSave={readSavedTide}
        onCourt={enterCourt}
      />
    )
  }

  // Show game board when playing
  return (
    <>
    <GameBoard
      key={session.id}
      session={openHarbor && memory ? { ...session, story_memory: { ...memory, tideglass: openHarbor } } : session}
      onQuest={openHarbor ? draft => setScreen({ session: session.id, quest: true, save: openHarbor, draft }) : undefined}
      harborDraft={active?.draft}
      destination={session.max_players === 1 ? destination?.location : undefined}
      currentPlayer={player}
      allPlayers={party}
      isGuest={isGuest}
      canPublishShareMoment={canPublishShareMoment}
      playStreak={playStreak}
      usPurchasesAllowed={usPurchasesAllowed}
      exploreScenesByLocationId={exploreScenesByLocationId}
      onGuestTurnSent={isGuest ? bumpGuestTurns : undefined}
      onGuestTurnSettled={isGuest ? refreshGuestTurns : undefined}
      onGuestTurnLimit={
        isGuest
          ? () => {
              setGuestCapRefused(true)
              setGuestPromptDismissed(false)
              refreshGuestTurns()
            }
          : undefined
      }
      guestTurnsUsed={guestTurnsUsed}
      guestSavePromptDismissed={guestPromptDismissed}
    />
    {isGuest ? (
      <GuestSavePrompt
        sessionId={session.id}
        guestTurnsUsed={guestTurnsUsed}
        dismissed={guestPromptDismissed}
        capRefused={guestCapRefused}
        onDismiss={() => setGuestPromptDismissed(true)}
      />
    ) : null}
    <OnboardingHost
      sessionId={session.id}
      locationId={player.location}
      hitPoints={player.hit_points}
      armorClass={player.armor_class}
    />
    </>
  )
}

function pausedTaleTitle(taleName?: string | null, heroName?: string | null): string {
  const tale = taleName?.trim()
  const hero = heroName?.trim()
  if (tale && hero) return `${hero}’s ${tale} is paused`
  if (hero) return `${hero}’s tale is paused`
  if (tale) return `${tale} is paused`
  return "This tale is paused"
}

function SavedTaleGate({
  sessionId,
  reason,
  taleName,
  heroName,
}: {
  sessionId: string
  reason: string
  taleName?: string | null
  heroName?: string | null
}) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle")
  const paused = reason === "paused"
  const resumeStarted = useRef(false)
  async function resume() {
    if (state === "busy") return
    setState("busy")
    try {
      await resumeGameSession(sessionId)
      window.location.reload()
    } catch {
      setState("failed")
    }
  }
  useEffect(() => {
    if (!paused || resumeStarted.current) return
    resumeStarted.current = true
    void resume()
    // Resume once when a paused tale is opened, including after Resume from the library.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, sessionId])
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="font-display text-3xl text-primary">
        {paused
          ? state === "failed"
            ? pausedTaleTitle(taleName, heroName)
            : `Reopening ${heroName?.trim() || taleName?.trim() || "your tale"}…`
          : reason === "archived"
            ? "This tale is archived"
            : reason === "finished"
              ? "This tale has ended"
              : "Couldn’t read your saved chapter"}
      </h1>
      <p>
        {paused
          ? state === "failed"
            ? "Continue from your last saved choice."
            : "Picking up from your last saved choice."
          : reason === "archived"
            ? "Restore this tale in My Adventures to continue."
            : "Your original save has been left in place."}
      </p>
      {state === "failed" && (
        <p role="alert">Couldn’t resume. Check your connection and try again.</p>
      )}
      {paused && state === "failed" && (
        <button
          type="button"
          className="min-h-12 rounded-xl bg-primary text-primary-foreground"
          onClick={() => void resume()}
        >
          Resume
        </button>
      )}
      {reason === "unreadable" && (
        <button
          type="button"
          className="min-h-11 underline"
          onClick={() => window.location.reload()}
        >
          Check again
        </button>
      )}
      <Link href="/" className="min-h-11 text-center underline">
        Back to My Adventures
      </Link>
    </main>
  )
}
