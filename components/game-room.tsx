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

  console.log("[v0] GameRoom state:", {
    sessionStatus: session.status,
    hasCharacter: characterCreated,
    playerReady: currentPlayer.is_ready,
    maxPlayers: session.max_players,
  })

  useEffect(() => {
    if (characterCreated && session.status === "playing" && !gameInitialized) {
      setGameInitialized(true)
      initializeGameStory(session.id, currentPlayer.player_token || "")
        .then(() => {
          console.log("[v0] Game story initialized")
        })
        .catch((error) => {
          console.error("[v0] Game initialization failed:", error)
        })
    }
  }, [characterCreated, session.status, session.id, gameInitialized, currentPlayer.player_token])

  // Show character creator if player hasn't created character yet
  if (!characterCreated) {
    console.log("[v0] Showing character creator")
    return (
      <CharacterCreator
        playerToken={currentPlayer.player_token || ""}
        onComplete={() => {
          console.log("[v0] Character creation complete, showing game")
          setCharacterCreated(true)
        }}
      />
    )
  }

  if (session.max_players === 1 && session.status === "playing") {
    console.log("[v0] Single player - showing game board")
    return <GameBoard session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
  }

  // Show waiting room if game hasn't started
  if (session.status === "waiting") {
    console.log("[v0] Showing waiting room")
    return <WaitingRoom session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
  }

  // Show game board when playing
  console.log("[v0] Showing game board")
  return <GameBoard session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
}
