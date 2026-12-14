"use client"

import type { GameSession, Player } from "@/lib/types"
import { CharacterCreator } from "./character-creator"
import { WaitingRoom } from "./waiting-room"
import { GameBoard } from "./game-board"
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
  const [characterCreated, setCharacterCreated] = useState(!!currentPlayer.character_name)

  // Show character creator if player hasn't created character yet
  if (!characterCreated) {
    return (
      <CharacterCreator
        sessionId={session.id}
        onComplete={() => {
          setCharacterCreated(true)
        }}
      />
    )
  }

  // Show waiting room if game hasn't started
  if (session.status === "waiting") {
    return <WaitingRoom session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
  }

  // Show game board when playing
  return (
    <GameBoard
      session={session}
      currentPlayer={currentPlayer}
      allPlayers={allPlayers}
      isGuest={isGuest}
      playStreak={playStreak}
      usPurchasesAllowed={usPurchasesAllowed}
    />
  )
}
