import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import {
  isAdultAccount,
  isAdultUserId,
  isGuest,
  requireSignedInAccount,
} from "@/lib/auth"
import { isKicked, isPlayerMuted, parsePartyGate } from "@/lib/game/party-gate"
import { getMatureTurnMeter } from "@/lib/ai/mature-turn-meter"
import { parseMatureCraft } from "@/lib/ai/content-mode"
import { readMatureOptIn } from "@/lib/mature/mature-opt-in"
import {
  resolveNarrationContentContext,
  type NarrationContentContext,
} from "@/lib/ai/narration-content-resolve"
import type { RegionGateRequest } from "@/lib/ai/mature-explicit-gate"
import type { StoryMemory } from "@/lib/game/story-memory"
import { headers } from "next/headers"
import { assertNoActiveCombat } from "@/lib/game/turn/turn-combat"

export async function requireTurnActor() {
  return requireSignedInAccount()
}

export async function loadTurnSessionAndPlayer(sessionId: string, userId: string) {
  const [[player], [session]] = await Promise.all([
    db
      .select()
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId))),
    db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)),
  ])
  if (!player) throw new Error("You are not a player in this game session")
  if (!session) throw new Error("Game session not found")
  if (session.status !== "playing") {
    throw new Error(`Game session is not active (status: ${session.status}). Only active sessions accept player actions.`)
  }
  assertNoActiveCombat(session.story_memory)
  const partyGate = parsePartyGate(
    session.story_memory && typeof session.story_memory === "object"
      ? (session.story_memory as { partyGate?: unknown }).partyGate
      : null,
  )
  if (isKicked(partyGate, userId)) throw new Error("PARTY_KICKED")
  return { player, session }
}

export async function loadSeatAdultFlags(sessionId: string) {
  const seatUserIds = await db
    .select({ user_id: players.user_id })
    .from(players)
    .where(eq(players.session_id, sessionId))
  const actorAdult = await isAdultAccount()
  const everySeatAdult = (
    await Promise.all(
      seatUserIds.map((seat) => (seat.user_id ? isAdultUserId(seat.user_id) : Promise.resolve(false))),
    )
  ).every(Boolean)
  return { seatUserIds, actorAdult, everySeatAdult }
}

export function assertMatureAgeGate(input: {
  contentMode: string | null | undefined
  actorAdult: boolean
  isDiceResult: boolean
}) {
  if (input.contentMode === "mature" && !input.actorAdult && !input.isDiceResult) {
    throw new Error("PARTY_AGE_REQUIRED")
  }
}

export function assertActorNotMuted(conditions: unknown, isDiceResult: boolean) {
  if (!isDiceResult && isPlayerMuted(Array.isArray(conditions) ? conditions.map(String) : null)) {
    throw new Error("PARTY_MUTED")
  }
}

export async function prepareNarrationContentForSession(input: {
  userId: string
  sessionId: string
  sessionContentMode: string | null | undefined
  actorAdult: boolean
  everySeatAdult: boolean
  storyMemory: StoryMemory
}): Promise<NarrationContentContext> {
  const meter = getMatureTurnMeter()
  const [guest, matureOptIn, siteMetrics, beatCounts, headerList] = await Promise.all([
    isGuest(),
    readMatureOptIn(input.userId),
    meter.loadSiteMetrics(),
    meter.loadTaleBeatCounts(input.sessionId),
    headers(),
  ])
  const regionReq: RegionGateRequest = {
    headers: headerList,
    stripeBillingState: null,
  }
  const craft = parseMatureCraft(input.storyMemory.player.craft) ?? undefined
  return resolveNarrationContentContext({
    isGuest: guest,
    isAdult: input.actorAdult,
    accountMatureOptIn: matureOptIn.enabled,
    hasRecordedMatureAttestation: matureOptIn.attestedAt != null,
    sessionContentMode: input.sessionContentMode,
    everySeatAdult: input.everySeatAdult,
    actorAdult: input.actorAdult,
    craft,
    regionReq,
    beatCounts,
    siteMetrics,
  })
}
