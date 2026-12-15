"use client"

import type { GameSession, Player } from "@/lib/types"
import { CharacterCreator } from "./character-creator"
import { WaitingRoom } from "./waiting-room"
import { Tideglass } from "./game/tideglass"
import { isTideComplete, readTide } from "@/lib/game/tideglass"
import { chooseTide } from "@/app/actions/tideglass-actions"
import { GameBoard } from "./game-board"
import { starterScenarioById } from "@/lib/game/starter-scenarios"
import { useState } from "react"

interface GameRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
  isGuest?: boolean
  playStreak?: number
  usPurchasesAllowed?: boolean
}

export function GameRoom({
  session,
  currentPlayer,
  allPlayers,
  isGuest = false,
  playStreak = 0,
  usPurchasesAllowed = true,
}: GameRoomProps) {
  const [created, setCreated] = useState<Player | null>(null)
  const saved =
    created?.id === currentPlayer.id && created.session_id === session.id ? created : null
  const player = currentPlayer.character_name ? currentPlayer : saved
  if (!player) {
    const scenarioId = session.story_memory?.starterScenarioId
    return (
      <CharacterCreator
        key={session.id}
        sessionId={session.id}
        recommendedId={
          typeof scenarioId === "string" ? starterScenarioById(scenarioId)?.archetypeId : undefined
        }
        onComplete={setCreated}
      />
    )
  }

  // The server props can still contain the empty seat until the next refresh.
  const party = allPlayers.map((seat) => (seat.id === player.id ? player : seat))

  // Show waiting room if game hasn't started
  if (session.status === "waiting") {
    return <WaitingRoom session={session} currentPlayer={player} allPlayers={party} />
  }

  const tide = readTide(session.story_memory?.tideglass)
  if (
    session.story_memory?.starterScenarioId === "sunken-court" &&
    session.max_players === 1 &&
    tide &&
    !isTideComplete(tide)
  ) {
    return (
      <Tideglass
        key={session.id}
        initial={tide}
        hero={player.character_name ?? "Hero"}
        onChoose={(step, action) => chooseTide({ sessionId: session.id, step, action })}
        onCourt={() => window.location.reload()}
      />
    )
  }

  // Show game board when playing
  return (
    <GameBoard
      session={session}
      currentPlayer={player}
      allPlayers={party}
      isGuest={isGuest}
      playStreak={playStreak}
      usPurchasesAllowed={usPurchasesAllowed}
    />
  )
}
