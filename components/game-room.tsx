"use client"

import type { GameSession, Player } from "@/lib/types"
import { CharacterCreator } from "./character-creator"
import { WaitingRoom } from "./waiting-room"
import { GameBoard } from "./game-board"
import { useState, useEffect } from "react"
import { initializeGameStory } from "@/app/actions/game-engine-actions"

interface GameRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function GameRoom({ session, currentPlayer, allPlayers }: GameRoomProps) {
  const [characterCreated, setCharacterCreated] = useState(!!currentPlayer.character_name)
  const [gameInitialized, setGameInitialized] = useState(false)

  useEffect(() => {
    if (characterCreated && session.status === "playing" && !gameInitialized) {
      setGameInitialized(true)
      initializeGameStory(session.id)
        .then(() => {
          console.log("[v0] Game story initialized")
        })
        .catch((error) => {
          console.error("[v0] Game initialization failed:", error)
        })
    }
  }, [characterCreated, session.status, session.id, gameInitialized])

  // Show character creator if player hasn't created character yet
  if (!characterCreated) {
    return (
      <CharacterCreator
        sessionId={session.id}
        onComplete={(characterName?: string) => {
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
  return <GameBoard session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
}
