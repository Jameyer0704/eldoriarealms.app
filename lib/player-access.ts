// Server-only module - only import in server components and server actions

import { sql } from "@/lib/db"
import type { Player } from "@/lib/types"

export async function requirePlayerToken(playerToken: string): Promise<Player> {
  const [player] = await sql<Player>`
    SELECT * FROM players
    WHERE player_token = ${playerToken}
  `

  if (!player) {
    throw new Error("Invalid player token")
  }

  return normalizePlayer(player)
}

export async function requireSessionPlayer(sessionId: string, playerToken: string): Promise<Player> {
  const [player] = await sql<Player>`
    SELECT * FROM players
    WHERE session_id = ${sessionId} AND player_token = ${playerToken}
  `

  if (!player) {
    throw new Error("Invalid player token")
  }

  return normalizePlayer(player)
}

export function normalizePlayer(player: Player): Player {
  if (player.spells && typeof player.spells === "string") {
    try {
      player.spells = JSON.parse(player.spells)
    } catch {
      player.spells = []
    }
  }

  return player
}
