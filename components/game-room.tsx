"use client"

import type { GameSession, Player } from "@/lib/types"
import { CharacterCreator } from "./character-creator"
import { WaitingRoom } from "./waiting-room"
import { GameBoard } from "./game-board"
import { useState, useEffect } from "react"
import { initializeGameStory } from "@/app/actions/game-engine-actions"
import { storeSession, updateStoredCharacter } from "@/lib/storage"

interface GameRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function GameRoom({ session, currentPlayer, allPlayers }: GameRoomProps) {
  const [characterCreated, setCharacterCreated] = useState(!!currentPlayer.character_name)
  const [gameInitialized, setGameInitialized] = useState(false)

  // Store session data for recovery on refresh
  useEffect(() => {
    if (currentPlayer.player_token) {
      storeSession({
        sessionId: session.id,
        playerId: currentPlayer.id,
        playerToken: currentPlayer.player_token,
        characterName: currentPlayer.character_name || undefined,
      })
    }
  }, [session.id, currentPlayer.id, currentPlayer.player_token, currentPlayer.character_name])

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
    return (
      <CharacterCreator
        playerToken={currentPlayer.player_token || ""}
        onComplete={(characterName?: string) => {
          setCharacterCreated(true)
          // Update stored session with character name
          if (characterName) {
            updateStoredCharacter(session.id, characterName)
          }
        }}
      />
    )
  }

  if (session.max_players === 1 && session.status === "playing") {
    return <GameBoard session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
  }

  // Show waiting room if game hasn't started
  if (session.status === "waiting") {
    return <WaitingRoom session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
  }

  // Show game board when playing
  return <GameBoard session={session} currentPlayer={currentPlayer} allPlayers={allPlayers} />
}
