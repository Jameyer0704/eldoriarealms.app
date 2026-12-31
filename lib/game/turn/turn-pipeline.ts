import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ResolvedExploreArrival } from "@/lib/game/explore/travel-resolve"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { resolveTurnIntent } from "@/lib/game/turn/turn-intent"
import { commitAuthoritativeTurn } from "@/lib/game/turn/turn-commit"
import { buildAuthoritativeFactsBlock } from "@/lib/game/turn/turn-narrator"
import type { TurnStateDelta } from "@/lib/game/turn/types"

/**
 * Phase A of every turn: resolve intent against authoritative state and commit
 * travel, pickups, NPC targets, combat context, weather, and quest steps
 * before the narrator is allowed to describe the result.
 */
export async function runStateFirstTurn(input: {
  sessionId: string
  playerId: string
  playerLocation: string
  action: string
  memory: Record<string, unknown> | null | undefined
  exploreTurn?: ExploreActionRequest
  arrival?: ResolvedExploreArrival
  skipTravel?: boolean
}): Promise<TurnStateDelta & { promptBlock: string }> {
  const raw = (input.memory ?? {}) as Record<string, unknown>
  const parsed = storyMemoryFromDb(raw, createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }))
  const intent = resolveTurnIntent({
    action: input.action,
    exploreTurn: input.exploreTurn,
    memory: parsed,
    location: input.playerLocation,
  })
  const delta = await commitAuthoritativeTurn({
    sessionId: input.sessionId,
    playerId: input.playerId,
    playerLocation: input.playerLocation,
    memory: raw,
    intent: input.skipTravel ? { ...intent, kind: intent.kind === "travel" ? "other" : intent.kind } : intent,
    arrival: input.skipTravel ? undefined : input.arrival,
  })
  return { ...delta, promptBlock: buildAuthoritativeFactsBlock(delta.facts) }
}
