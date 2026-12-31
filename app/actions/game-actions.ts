"use server"

import { db } from "@/lib/db/index"
import { gameSessions, players, sessionInvites, gameEvents, user } from "@/lib/db/schema"
import {
  requireSignedInAccount,
  requirePlayUser,
  requireAccountUser,
  getAuthSession,
  isAdultAccount,
  isAdultUserId,
} from "@/lib/auth"
import { readMatureOptIn } from "@/lib/mature/mature-opt-in"
import { isGuestEmail } from "@/lib/auth/guest-session"
import { assertCanJoinSession } from "@/app/actions/party-actions"
import { canEnableMature } from "@/lib/game/party-gate"
import { assertCanCreateAdventure, EntitlementError } from "@/lib/billing/entitlements"
import { getUserTier } from "@/lib/billing/quota"
import type { Tier } from "@/lib/billing/plans"
import {
  MATURE_AGE_REQUIRED,
  MATURE_SIGN_IN_REQUIRED,
  parseMatureCraft,
  type MatureCraft,
} from "@/lib/ai/content-mode"
import { applyHarborCampaignStart, createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import {
  applyStarterScenario,
  sanitizeStarterScenarioId,
  starterScenarioById,
} from "@/lib/game/starter-scenarios"
import { applyCustomWorld, parseCustomWorld, premiseDecision } from "@/lib/game/custom-world"
import { parseDifficultyMode, type DifficultyMode } from "@/lib/game/difficulty"
import { characterMetaFromConditions } from "@/lib/game/character-meta"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { eq, and, desc, sql, inArray } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { tideStart, tidePlaces } from "@/lib/game/tideglass"
import { randomUUID } from "crypto"
import { pickSliceStartRegion } from "@/lib/world2d/spawn/start-region"
import { z } from "zod"
import { resolveLeaveAction } from "@/lib/game/leave"
import { omitPlayerNotesFromMemory } from "@/lib/game/player-notes"
import { GAME_SESSION_ACCESS_DENIED } from "@/lib/auth/game-session-access"
import { assertSessionAccess, SESSION_NOT_FOUND } from "@/lib/auth/assert-session-access"
import { omitTurnReactionsFromMemory } from "@/lib/game/turn-reactions"

/**
 * New games whose insert names no place start on the Harbor docks, a playable 2D
 * region. Written explicitly so the players.location column default ("Rivervale")
 * never decides the start. The tile inside the region is still the seeded spawn.
 */
const DEFAULT_NEW_GAME_LOCATION = "Harbor Docks"

function locationRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** Original start location for a player joining a party. Explicit for every insert. */
function recordedGameStartLocation(memory: unknown): string | null {
  const m = locationRecord(memory)
  if (!m) return null
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v : null)
  const recorded = text(m.gameStartLocation)
  if (recorded) return recorded
  if (m.tideglass) return tidePlaces[0]
  if (m.startRegion === "rivervale") return "Rivervale Quays"
  const scenario = typeof m.starterScenarioId === "string"
    ? starterScenarioById(m.starterScenarioId)
    : undefined
  if (scenario) return scenario.location
  const custom = parseCustomWorld(m.customWorld)
  if (custom) return custom.location
  return null
}

// Validation schemas
const createSessionSchema = z.object({
  sessionName: z.string().min(1).max(100),
  isSinglePlayer: z.boolean().default(false),
  matureMode: z.boolean().default(false),
})

const createGameWithEmptyPlayerSchema = z.object({
  sessionName: z.string().min(1).max(100),
  isSinglePlayer: z.boolean().default(false),
  matureMode: z.boolean().default(false),
  difficulty: z.enum(["story", "standard", "hard"]).optional(),
  scenarioId: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  customWorld: z.unknown().optional(),
  tideglass: z.boolean().optional(),
})

const joinSessionSchema = z.object({
  session_id: z.string().uuid(),
  character_name: z.string().min(1).max(100),
  character_class: z.string().min(1).max(50),
  character_race: z.string().min(1).max(50),
  stats: z.object({
    str: z.number().min(1).max(20),
    dex: z.number().min(1).max(20),
    con: z.number().min(1).max(20),
    int: z.number().min(1).max(20),
    wis: z.number().min(1).max(20),
    cha: z.number().min(1).max(20),
  }).optional(),
})

// Types
export type GameSession = typeof gameSessions.$inferSelect
export type Player = typeof players.$inferSelect

/** Check the account behind the play identity, including same-request guest starts. */
async function matureModeDenial(userId: string) {
  const authSession = await getAuthSession()
  if (!authSession?.user?.id || authSession.user.id !== userId || isGuestEmail(authSession.user.email)) {
    return MATURE_SIGN_IN_REQUIRED
  }
  if (!(await isAdultAccount())) return MATURE_AGE_REQUIRED
  const consent = await readMatureOptIn(userId)
  return consent.enabled && consent.attestedAt ? null : "MATURE_OPT_IN_REQUIRED"
}

async function assertMatureAllowed(userId: string): Promise<void> {
  const denial = await matureModeDenial(userId)
  if (denial) throw new Error(denial)
}

// Create a new game session
export async function createGameSession(
  sessionName: string,
  isSinglePlayer = false,
  matureMode = false
): Promise<GameSession> {
  const input = createSessionSchema.parse({ sessionName, isSinglePlayer, matureMode })
  const { id: userId } = await requireAccountUser()
  if (input.matureMode) await assertMatureAllowed(userId)
  await assertCanCreateAdventure(userId)

  const sessionId = randomUUID()
  
  const [session] = await db.insert(gameSessions).values({
    id: sessionId,
    owner_user_id: userId,
    name: input.sessionName,
    status: input.isSinglePlayer ? "playing" : "waiting",
    max_players: input.isSinglePlayer ? 1 : 4,
    content_mode: input.matureMode ? "mature" : "standard",
  }).returning()

  revalidatePath("/")
  return session
}

// Create a new game session and an empty player row for the current user.
// The empty player row (no character_name/class/race) will trigger CharacterCreator
// on the game page instead of the old auto-assigned Fighter/Human path.
export async function createGameWithEmptyPlayer(
  sessionName: string,
  isSinglePlayer = false,
  matureMode = false,
  difficulty?: DifficultyMode,
  scenarioId?: string,
  customWorldRaw?: unknown,
  tideglass = false,
  attestedGuestUserId?: string,
): Promise<GameSession | { ok: false; code: "ADVENTURE_LIMIT"; tier: Tier }> {
  const input = createGameWithEmptyPlayerSchema.parse({
    sessionName,
    isSinglePlayer,
    matureMode,
    difficulty,
    scenarioId,
    customWorld: customWorldRaw,
    tideglass,
  })
  const { id: userId } = await requirePlayUser(
    attestedGuestUserId ? { attestedGuestUserId } : undefined,
  )
  const [ownerRow] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId))
  const guest = isGuestEmail(ownerRow?.email)
  const playInput = guest
    ? { ...input, isSinglePlayer: true, matureMode: false as const }
    : input
  if (playInput.matureMode) await assertMatureAllowed(userId)
  try {
    await assertCanCreateAdventure(userId)
  } catch (error) {
    if (error instanceof EntitlementError && error.code === "ADVENTURE_LIMIT") {
      return { ok: false, code: "ADVENTURE_LIMIT", tier: await getUserTier(userId) }
    }
    throw error
  }


  const sessionId = randomUUID()
  const mode = parseDifficultyMode(playInput.difficulty)
  const scenario = starterScenarioById(sanitizeStarterScenarioId(playInput.scenarioId))
  const sliceStartEligible =
    Boolean(playInput.tideglass) &&
    scenario?.id === "sunken-court" &&
    playInput.isSinglePlayer &&
    !playInput.matureMode
  // Guest quick start is pinned to Harbor Docks (CEO decision, 99c86bf).
  // Signed-in solo slice games keep the seeded Harbor/Rivervale pick.
  const startPick = sliceStartEligible
    ? guest
      ? {
          regionId: "harbor_estuary" as const,
          locationId: "loc_harbor_docks" as const,
          label: "Harbor Docks" as const,
        }
      : pickSliceStartRegion(sessionId)
    : null
  const harborStart = sliceStartEligible && startPick?.regionId === "harbor_estuary"
  const rivervaleStart = sliceStartEligible && startPick?.regionId === "rivervale"
  const seedMemory = createEmptyStoryMemory({
    pronouns: "she/her",
    loveInterest: "anyone",
    ...(harborStart ? { start: "harbor" as const } : {}),
  })
  seedMemory.player.difficulty = mode
  const premiseRaw =
    playInput.customWorld && typeof playInput.customWorld === "object"
      ? (playInput.customWorld as { premise?: unknown }).premise
      : undefined
  const premise = playInput.customWorld ? premiseDecision(premiseRaw) : { blocked: false as const }
  if (premise.blocked) throw new Error("FICTION_LIMIT")
  const custom = scenario
    ? undefined
    : parseCustomWorld(
        playInput.customWorld && typeof playInput.customWorld === "object"
          ? { ...(playInput.customWorld as object), premise: premise.premise }
          : undefined,
      )
  const seeded = scenario
    ? applyStarterScenario({ ...seedMemory, starterScenarioId: scenario.id }, scenario)
    : custom
      ? applyCustomWorld(seedMemory, custom)
      : seedMemory
  const memory = harborStart ? applyHarborCampaignStart(seeded) : seeded
  // Default games (no scenario, custom world, or tideglass slice start) seed the
  // Rivervale scene. Multiplayer boards read the scene directly (savedScene only
  // rewrites solo scenes from the player row), so point the scene at Harbor too.
  const defaultHarborStart =
    !sliceStartEligible && !scenario && !custom && !memory.tideglass && !memory.lastTurn
  if (defaultHarborStart && memory.scene && /^rivervale$/i.test(String(memory.scene.where ?? "").trim())) {
    memory.scene = { ...memory.scene, where: DEFAULT_NEW_GAME_LOCATION }
  }

  if (harborStart) {
    memory.tideglass = tideStart()
  } else if (rivervaleStart && startPick) {
    memory.scene = { ...memory.scene, where: startPick.label }
    ;(memory as unknown as Record<string, unknown>).world = {
      ...(((memory as unknown as Record<string, unknown>).world as Record<string, unknown> | undefined) ?? {}),
      currentLocationId: startPick.locationId,
    }
    ;(memory as unknown as Record<string, unknown>).startRegion = startPick.regionId
  }

  const startLocation: string = memory.tideglass
    ? tidePlaces[0]
    : rivervaleStart && startPick
      ? startPick.label
      : scenario
        ? scenario.location
        : custom
          ? custom.location
          : DEFAULT_NEW_GAME_LOCATION
  const storedMemory = memory as unknown as Record<string, unknown>
  if (!sliceStartEligible && !memory.tideglass) {
    storedMemory.gameStartLocation = startLocation
  }
  if ((scenario || custom) && !sliceStartEligible && !memory.tideglass) {
    storedMemory.harborBoardFallback = true
  }

  // Session + empty player are one atomic unit: a half-created game (session
  // without the owner's player row) renders as a broken /join redirect.
  const session = await db.transaction(async (tx) => {
    // 1. Insert the game session
    const [created] = await tx.insert(gameSessions).values({
      id: sessionId,
      owner_user_id: userId,
      name: playInput.sessionName,
      status: playInput.isSinglePlayer ? "playing" : "waiting",
      max_players: playInput.isSinglePlayer ? 1 : 4,
      content_mode: playInput.matureMode ? "mature" : "standard",
      story_memory: memory as unknown as Record<string, unknown>,
    }).returning()

    // 2. Insert an empty player row (character fields left null) so that:
    //    a) getMyPlayer() returns this row (avoiding the /join redirect), and
    //    b) game-room.tsx sees character_name === null → renders CharacterCreator.
    await tx.insert(players).values({
      user_id: userId,
      session_id: sessionId,
      location: startLocation,
      // character_name, character_class, character_race, background, alignment are nullable
      // and intentionally omitted — CharacterCreator will fill them via createCharacter().
    })

    return created
  })

  revalidatePath("/")
  return session
}

/**
 * Persist the campaign's content mode. Only the host can change it, and turning
 * mature mode on requires an attested 18+ account. Returns a code instead of
 * throwing so the client can show the reason (server-action errors are redacted).
 */
export async function setSessionContentMode(
  sessionId: string,
  mature: boolean,
): Promise<{ ok: true } | { ok: false; code: string }> {
  if (typeof mature !== "boolean") return { ok: false, code: "INVALID_MODE" }
  const { id: userId } = await requireAccountUser()
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId))
  if (!session) return { ok: false, code: "NOT_FOUND" }
  if (session.owner_user_id !== userId) return { ok: false, code: "NOT_HOST" }

  const result = await db.transaction(async (tx) => {
    const [locked] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!locked) return { ok: false as const, code: "NOT_FOUND" }
    if (locked.owner_user_id !== userId) return { ok: false as const, code: "NOT_HOST" }

    if (mature) {
      const denial = await matureModeDenial(userId)
      if (denial) return { ok: false as const, code: denial }

      const seats = await tx
        .select({ user_id: players.user_id })
        .from(players)
        .where(eq(players.session_id, sessionId))
      const flags = await Promise.all(
        seats.map((seat) => (seat.user_id ? isAdultUserId(seat.user_id) : Promise.resolve(false))),
      )
      if (!canEnableMature({ hostAdult: true, everySeatAdult: flags.every(Boolean) })) {
        return { ok: false as const, code: "PARTY_AGE_INCOMPLETE" }
      }
    }

    await tx
      .update(gameSessions)
      .set({ content_mode: mature ? "mature" : "standard", updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))

    return { ok: true as const }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}

export async function setMatureCraft(
  sessionId: string,
  craft: MatureCraft,
): Promise<{ ok: true } | { ok: false; code: string }> {
  const { id: userId } = await requireAccountUser()
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId))
  if (!session) return { ok: false, code: "NOT_FOUND" }
  if (session.owner_user_id !== userId) return { ok: false, code: "NOT_HOST" }

  const parsed = parseMatureCraft(craft)
  if (!parsed) return { ok: false, code: "INVALID_CRAFT" }

  const [hostPlayer] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    .limit(1)

  const hostMeta = hostPlayer ? characterMetaFromConditions(hostPlayer.conditions ?? undefined) : null
  const fallback = createEmptyStoryMemory({
    pronouns: hostMeta?.pronouns ?? "she/her",
    loveInterest: hostMeta?.loveInterest ?? "anyone",
  })
  await db.transaction(async (tx) => {
    const [fresh] = await tx.select({ memory: gameSessions.story_memory }).from(gameSessions)
      .where(and(eq(gameSessions.id, sessionId), eq(gameSessions.owner_user_id, userId))).for("update")
    if (!fresh) throw new Error("NOT_FOUND")
    const base = storyMemoryFromDb(fresh.memory, fallback)
    await tx.update(gameSessions).set({
      story_memory: { ...base, ...fresh.memory, player: { ...base.player, craft: parsed } },
      updated_at: new Date(),
    }).where(eq(gameSessions.id, sessionId))
  })

  revalidatePath(`/game/${sessionId}`)
  return { ok: true }
}

export async function setCampaignDifficulty(
  sessionId: string,
  mode: DifficultyMode,
): Promise<{ ok: true } | { ok: false; code: string }> {
  if (mode !== "story" && mode !== "standard" && mode !== "hard") {
    return { ok: false, code: "INVALID_DIFFICULTY" }
  }

  const { id: userId } = await requireSignedInAccount()
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId))
  if (!session) return { ok: false, code: "NOT_FOUND" }
  if (session.owner_user_id !== userId) return { ok: false, code: "NOT_HOST" }

  const [hostPlayer] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    .limit(1)

  const hostMeta = hostPlayer ? characterMetaFromConditions(hostPlayer.conditions ?? undefined) : null
  const fallback = createEmptyStoryMemory({
    pronouns: hostMeta?.pronouns ?? "she/her",
    loveInterest: hostMeta?.loveInterest ?? "anyone",
  })
  const base: StoryMemory = storyMemoryFromDb(session.story_memory, fallback)
  const next: StoryMemory = {
    ...base,
    player: {
      ...base.player,
      difficulty: mode,
    },
  }

  await db
    .update(gameSessions)
    .set({ story_memory: next as unknown as Record<string, unknown>, updated_at: new Date() })
    .where(eq(gameSessions.id, sessionId))

  revalidatePath(`/game/${sessionId}`)
  return { ok: true }
}

// Get user's game sessions (sessions they own or are a player in)
// Returns all sessions (owned + joined, deduped) sorted by updated_at desc,
// falling back to created_at when updated_at is null.
export async function getMyGameSessions(): Promise<GameSession[]> {
  const { id: userId } = await requireSignedInAccount()

  // Get sessions user owns
  const ownedSessions = await db.select().from(gameSessions)
    .where(eq(gameSessions.owner_user_id, userId))

  // Get sessions user is playing in
  const playerRecords = await db.select({ session_id: players.session_id })
    .from(players)
    .where(eq(players.user_id, userId))

  const playerSessionIds = playerRecords.map(p => p.session_id)

  // Get those sessions if not already owned
  let joinedSessions: GameSession[] = []
  if (playerSessionIds.length > 0) {
    const allJoinedSessions = await db.select().from(gameSessions)
      .where(inArray(gameSessions.id, playerSessionIds))

    // Filter out ones we already own
    const ownedIds = new Set(ownedSessions.map(s => s.id))
    joinedSessions = allJoinedSessions.filter(s => !ownedIds.has(s.id))
  }

  // Combine, dedupe (ownedIds guard above), then sort by updated_at desc,
  // falling back to created_at for rows where updated_at is null.
  const combined = [...ownedSessions, ...joinedSessions]
  combined.sort((a, b) => {
    const aTime = (a.updated_at ?? a.created_at).getTime()
    const bTime = (b.updated_at ?? b.created_at).getTime()
    return bTime - aTime
  })

  return combined.map((session) =>
    session.owner_user_id === userId
      ? session
      : {
          ...session,
          story_memory: omitTurnReactionsFromMemory(
            omitPlayerNotesFromMemory(session.story_memory ?? null),
          ),
        },
  )
}

// Save & exit: pause a solo session so the player can safely return to the
// lobby (state is already persisted; pausing blocks further AI turns).
// Multiplayer sessions keep running for the rest of the party.
export async function pauseGameSession(session_id: string): Promise<void> {
  const id = z.string().uuid().parse(session_id)
  const { id: userId } = await requireSignedInAccount()

  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, id))
  if (!session) throw new Error("Game session not found")

  if (session.owner_user_id === userId && session.max_players === 1 && session.status === "playing") {
    await db.update(gameSessions)
      .set({ status: "paused", updated_at: new Date() })
      .where(eq(gameSessions.id, id))
  }
  revalidatePath("/")
}

// Resume a paused session for any member (owner or joined player).
export async function resumeGameSession(session_id: string): Promise<void> {
  const id = z.string().uuid().parse(session_id)
  const { id: userId } = await requireSignedInAccount()

  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, id))
  if (!session || session.status !== "paused") return

  const [member] = await db.select({ id: players.id }).from(players)
    .where(and(eq(players.session_id, id), eq(players.user_id, userId)))

  if (session.owner_user_id === userId || member) {
    await db.update(gameSessions)
      .set({ status: "playing", updated_at: new Date() })
      .where(eq(gameSessions.id, id))
    revalidatePath("/")
  }
}

// Leave or delete a game session.
// - Owner of a SOLO game (or the only remaining member): hard-deletes the
//   entire game; FKs cascade child rows.
// - Owner of a MULTIPLAYER game with other members: leaves without destroying
//   the party's progress — ownership transfers to the longest-tenured remaining
//   member ("host migration") and only the leaving owner's own player row is
//   removed. (Previously the owner leaving deleted the whole campaign, so one
//   person quitting wiped everyone's progress.)
// - Non-owner player: abandons by removing only their own inventory + player row.
// - Neither: throws an access error.
export async function leaveGameSession(
  session_id: string
): Promise<{ deleted: true } | { transferred: true; newOwnerUserId: string } | { abandoned: true }> {
  const sessionIdParsed = z.string().uuid().parse(session_id)
  const { id: userId } = await requireSignedInAccount()

  // Load the session
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, sessionIdParsed))

  if (!session) {
    throw new Error("Game session not found")
  }

  if (session.owner_user_id === userId) {
    // Find the other distinct members (a player row with a different user).
    const members = await db
      .select({ user_id: players.user_id })
      .from(players)
      .where(eq(players.session_id, sessionIdParsed))
      .orderBy(players.created_at)
    const otherOwners = members
      .map((m) => m.user_id)
      .filter((uid): uid is string => !!uid && uid !== userId)

    const outcome = resolveLeaveAction({
      isOwner: true,
      maxPlayers: session.max_players ?? 1,
      otherMemberCount: otherOwners.length,
    })

    // Multiplayer with someone else still in it → host migration, preserve the
    // campaign. Solo, or the owner is the last member → delete outright.
    if (outcome === "transfer") {
      const heir = otherOwners[0]
      await db.transaction(async (tx) => {
        await tx.update(gameSessions)
          .set({ owner_user_id: heir, updated_at: new Date() })
          .where(eq(gameSessions.id, sessionIdParsed))
        // Remove only the leaving owner's player row(s); inventory cascades and
        // the turn pointer auto-nulls via FK (migration 014) if it was theirs.
        await tx.delete(players)
          .where(and(eq(players.session_id, sessionIdParsed), eq(players.user_id, userId)))
      })
      revalidatePath("/")
      return { transferred: true, newOwnerUserId: heir } as const
    }

    // --- Delete the entire game ---
    // FKs cascade players/inventory/game_events/game_engine_outputs/invites
    // (migration 013); ai_audit_log rows are detached (SET NULL), never deleted
    // — usage history must survive or deleting a game would refund quota.
    await db.delete(gameSessions).where(eq(gameSessions.id, sessionIdParsed))

    revalidatePath("/")
    return { deleted: true } as const
  }

  // --- Non-owner path: check if caller has a player row ---
  const [callerPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, sessionIdParsed),
      eq(players.user_id, userId)
    ))

  if (!callerPlayer) {
    throw new Error("You don't have access to this game session")
  }

  // Abandon: delete this player's row (inventory cascades via FK)
  await db.delete(players).where(eq(players.id, callerPlayer.id))

  revalidatePath("/")
  return { abandoned: true } as const
}

// Toggle invite-only joining (owner only). When on, joining requires a valid
// invite link; open join-by-uuid is rejected.
export async function setSessionInviteOnly(session_id: string, inviteOnly: boolean): Promise<void> {
  const id = z.string().uuid().parse(session_id)
  const { id: userId } = await requireAccountUser()

  const updated = await db.update(gameSessions)
    .set({ invite_only: inviteOnly, updated_at: new Date() })
    .where(and(eq(gameSessions.id, id), eq(gameSessions.owner_user_id, userId)))
    .returning({ id: gameSessions.id })

  if (updated.length === 0) {
    throw new Error("Session not found or you don't own it")
  }
  revalidatePath(`/game/${id}`)
}

// Get a single game session
export async function getGameSession(
  session_id: string,
  actorUserId?: string,
): Promise<GameSession | null> {
  const userId = actorUserId ?? (await requirePlayUser()).id
  
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))

  if (!session) return null
  
  // Verify user has access (owns or is a player)
  if (session.owner_user_id === userId) return session
  
  const [playerAccess] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!playerAccess) {
    throw new Error(GAME_SESSION_ACCESS_DENIED)
  }

  return {
    ...session,
    story_memory: omitTurnReactionsFromMemory(omitPlayerNotesFromMemory(session.story_memory ?? null)),
  }
}

export async function getSessionStoryMemory(session_id: string) {
  await requirePlayUser()
  const session = await getGameSession(session_id)
  if (!session) return null
  return session.story_memory
}

// Create an invite link for a session
export async function createSessionInvite(session_id: string, maxUses?: number): Promise<string> {
  const { id: userId } = await requireAccountUser()
  
  // Verify user owns the session
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  const inviteToken = randomUUID()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  
  await db.insert(sessionInvites).values({
    id: randomUUID(),
    session_id: session_id,
    created_by_user_id: userId,
    invite_token: inviteToken,
    expires_at: expiresAt,
    max_uses: maxUses || null,
    current_uses: 0,
  })
  
  return inviteToken
}

type GameTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function partyJoinLocation(
  tx: GameTransaction,
  session: Pick<typeof gameSessions.$inferSelect, "id" | "owner_user_id" | "story_memory">,
): Promise<string> {
  const recorded = recordedGameStartLocation(session.story_memory)
  if (recorded) return recorded
  // Older games did not record a start. Keep a new joiner with the host without
  // rewriting the older game.
  const [host] = await tx
    .select({ location: players.location })
    .from(players)
    .where(and(eq(players.session_id, session.id), eq(players.user_id, session.owner_user_id)))
  if (host?.location?.trim()) return host.location
  const scene = locationRecord(locationRecord(session.story_memory)?.scene)
  if (typeof scene?.where === "string" && scene.where.trim()) return scene.where
  return DEFAULT_NEW_GAME_LOCATION
}

// Join a game session via invite
export async function joinGameSessionWithInvite(
  inviteToken: string,
  character_name: string,
  character_class: string,
  character_race: string,
  stats?: { str: number; dex: number; con: number; int: number; wis: number; cha: number }
): Promise<Player> {
  const { id: userId } = await requireAccountUser()

  // Find the invite
  const [invite] = await db.select().from(sessionInvites)
    .where(eq(sessionInvites.invite_token, inviteToken))

  if (!invite) {
    throw new Error("Invalid invite link")
  }

  if (new Date() > invite.expires_at) {
    throw new Error("This invite link has expired")
  }

  // Calculate stats
  const playerStats = stats || { str: 14, dex: 14, con: 14, int: 10, wis: 12, cha: 10 }
  const conMod = Math.floor((playerStats.con - 10) / 2)
  const dexMod = Math.floor((playerStats.dex - 10) / 2)
  const baseHp = 10 + conMod

  // Usage increment, capacity check, and player insert are one transaction so
  // racing joins can't exceed max_uses or max_players. The unique
  // (session_id, user_id) index rejects duplicate joins at the database level.
  let player: Player
  try {
    player = await db.transaction(async (tx) => {
      // Atomic guarded increment: fails the join when uses are exhausted.
      const consumed = await tx.update(sessionInvites)
        .set({ current_uses: sql`${sessionInvites.current_uses} + 1` })
        .where(and(
          eq(sessionInvites.id, invite.id),
          sql`(${sessionInvites.max_uses} IS NULL OR ${sessionInvites.current_uses} < ${sessionInvites.max_uses})`,
        ))
        .returning({ id: sessionInvites.id })
      if (consumed.length === 0) {
        throw new Error("This invite link has reached its maximum uses")
      }

      const [session] = await tx
        .select()
        .from(gameSessions)
        .where(eq(gameSessions.id, invite.session_id))
        .for("update")
      if (!session) throw new Error("Game session not found")

      const sessionPlayers = await tx.select({ id: players.id }).from(players)
        .where(eq(players.session_id, invite.session_id))
      if (sessionPlayers.length >= (session.max_players || 4)) {
        throw new Error("This game session is full")
      }

      const [existingSeat] = await tx
        .select({ id: players.id })
        .from(players)
        .where(and(eq(players.session_id, invite.session_id), eq(players.user_id, userId)))
      if (!existingSeat) {
        await assertCanJoinSession(session, userId)
      }

      const [created] = await tx.insert(players).values({
        id: randomUUID(),
        user_id: userId,
        session_id: invite.session_id,
        location: await partyJoinLocation(tx, session),
        character_name: character_name,
        character_class: character_class,
        character_race: character_race,
        strength: playerStats.str,
        dexterity: playerStats.dex,
        constitution: playerStats.con,
        intelligence: playerStats.int,
        wisdom: playerStats.wis,
        charisma: playerStats.cha,
        hit_points: baseHp,
        max_hit_points: baseHp,
        armor_class: 10 + dexMod,
      }).returning()
      return created
    })
  } catch (err) {
    if (err instanceof Error && /idx_players_session_user|duplicate key/i.test(err.message)) {
      throw new Error("You already have a character in this game")
    }
    throw err
  }

  revalidatePath("/")
  return player
}

// Join a game session (anyone can join with the session ID)
export async function joinGameSession(
  session_id: string,
  character_name: string,
  character_class: string,
  character_race: string,
  stats?: { str: number; dex: number; con: number; int: number; wis: number; cha: number }
): Promise<Player> {
  const input = joinSessionSchema.parse({ 
    session_id, 
    character_name, 
    character_class, 
    character_race,
    stats 
  })
  const { id: userId } = await requireAccountUser()
  
  // Verify session exists
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, input.session_id))

  if (!session) {
    throw new Error("Game session not found")
  }

  if (session.invite_only) {
    throw new Error("This game is invite-only — ask the owner for an invite link")
  }

  // Check if user already has a player
  const [existingPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, input.session_id),
      eq(players.user_id, userId)
    ))

  if (existingPlayer) {
    return existingPlayer
  }

  if ((session.max_players ?? 1) <= 1) {
    throw new Error("Game session not found")
  }

  // Calculate stats
  const playerStats = input.stats || { str: 14, dex: 14, con: 14, int: 10, wis: 12, cha: 10 }
  const conMod = Math.floor((playerStats.con - 10) / 2)
  const dexMod = Math.floor((playerStats.dex - 10) / 2)
  const baseHp = 10 + conMod

  // Capacity check + insert in one transaction; the unique (session_id,
  // user_id) index resolves duplicate-join races at the database level.
  let player: Player
  try {
    player = await db.transaction(async (tx) => {
      const [locked] = await tx
        .select()
        .from(gameSessions)
        .where(eq(gameSessions.id, input.session_id))
        .for("update")
      if (!locked) throw new Error("Game session not found")

      const sessionPlayers = await tx.select({ id: players.id }).from(players)
        .where(eq(players.session_id, input.session_id))
      const [alreadySeated] = await tx
        .select()
        .from(players)
        .where(and(eq(players.session_id, input.session_id), eq(players.user_id, userId)))
      if (alreadySeated) return alreadySeated
      await assertCanJoinSession(locked, userId)
      const cap = locked.max_players || 4
      if (sessionPlayers.length >= cap) {
        throw new Error(`This game is full (max ${cap} players)`)
      }

      const [created] = await tx.insert(players).values({
        id: randomUUID(),
        user_id: userId,
        session_id: input.session_id,
        location: await partyJoinLocation(tx, locked),
        character_name: input.character_name,
        character_class: input.character_class,
        character_race: input.character_race,
        strength: playerStats.str,
        dexterity: playerStats.dex,
        constitution: playerStats.con,
        intelligence: playerStats.int,
        wisdom: playerStats.wis,
        charisma: playerStats.cha,
        hit_points: baseHp,
        max_hit_points: baseHp,
        armor_class: 10 + dexMod,
      }).returning()
      return created
    })
  } catch (err) {
    if (err instanceof Error && /idx_players_session_user|duplicate key/i.test(err.message)) {
      const [raced] = await db.select().from(players)
        .where(and(eq(players.session_id, input.session_id), eq(players.user_id, userId)))
      if (raced) return raced
    }
    throw err
  }

  revalidatePath(`/game/${input.session_id}`)
  return player
}

// Join a game session with an empty player row so the joiner lands in CharacterCreator.
// Used by the /join/[id] invite flow.
export async function joinGameSessionEmpty(session_id: string): Promise<Player> {
  const sessionIdParsed = z.string().uuid().parse(session_id)
  const { id: userId } = await requireAccountUser()

  // Verify session exists
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, sessionIdParsed))

  if (!session) {
    throw new Error("Game session not found")
  }

  if (session.status === "finished") {
    throw new Error("This game has already finished")
  }

  if ((session.max_players ?? 1) <= 1) {
    const [member] = await db.select({ id: players.id }).from(players)
      .where(and(eq(players.session_id, sessionIdParsed), eq(players.user_id, userId)))
    if (!member) throw new Error("Game session not found")
  }

  if (session.invite_only) {
    // Open join-by-uuid is disabled for invite-only sessions; members who
    // already have a player row pass through the transaction below.
    const [member] = await db.select({ id: players.id }).from(players)
      .where(and(eq(players.session_id, sessionIdParsed), eq(players.user_id, userId)))
    if (!member && session.owner_user_id !== userId) {
      throw new Error("This game is invite-only — ask the owner for an invite link")
    }
  }

  // Capacity check + insert in one transaction; duplicate joins resolve via
  // the unique (session_id, user_id) index instead of a racy pre-check.
  let player: Player
  try {
    player = await db.transaction(async (tx) => {
      const [locked] = await tx
        .select()
        .from(gameSessions)
        .where(eq(gameSessions.id, sessionIdParsed))
        .for("update")
      if (!locked) throw new Error("Game session not found")

      const sessionPlayers = await tx.select().from(players)
        .where(eq(players.session_id, sessionIdParsed))

      // Return existing empty player if the user already has a row
      const existing = sessionPlayers.find(p => p.user_id === userId)
      if (existing) {
        return existing
      }

      await assertCanJoinSession(locked, userId)

      if (sessionPlayers.length >= (locked.max_players || 4)) {
        throw new Error("This game is full (max " + (locked.max_players || 4) + " players)")
      }

      const [created] = await tx.insert(players).values({
        user_id: userId,
        session_id: sessionIdParsed,
        location: await partyJoinLocation(tx, locked),
        // character fields intentionally null — CharacterCreator fills them
      }).returning()
      return created
    })
  } catch (err) {
    if (err instanceof Error && /idx_players_session_user|duplicate key/i.test(err.message)) {
      const [raced] = await db.select().from(players)
        .where(and(eq(players.session_id, sessionIdParsed), eq(players.user_id, userId)))
      if (raced) return raced
    }
    throw err
  }

  revalidatePath(`/game/${sessionIdParsed}`)
  return player
}

// Get players in a session
export async function getSessionPlayers(session_id: string, actorUserId?: string): Promise<Player[]> {
  // Verify user has access
  await getGameSession(session_id, actorUserId) // This will throw if no access
  
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))
    .orderBy(players.created_at)
  
  return sessionPlayers
}

// Get current user's player in a session
export async function getMyPlayer(session_id: string, actorUserId?: string): Promise<Player | null> {
  const userId = actorUserId ?? (await requirePlayUser()).id
  
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  return player || null
}

// Start the game (owner only)
export async function startGame(session_id: string): Promise<void> {
  const { id: userId } = await requireSignedInAccount()
  
  // Verify ownership
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  if (session.status !== "waiting") {
    throw new Error("Game has already started")
  }
  
  // Get players
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))
  
  if (sessionPlayers.length === 0) {
    throw new Error("Need at least one player to start")
  }
  
  // Start the game
  await db.update(gameSessions)
    .set({
      status: "playing",
      started_at: new Date(),
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, session_id))
  
  // Add game started event
  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id,
    event_type: "system",
    message: "The adventure begins!",
  })
  
  revalidatePath(`/game/${session_id}`)
}

// Advance to next turn
export async function advanceTurn(session_id: string): Promise<void> {
  const { id: userId } = await requireSignedInAccount()
  
  // Get session
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))
  
  if (!session) {
    throw new Error("Session not found")
  }
  
  // Get current player (verify it's their turn)
  const [currentPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!currentPlayer) {
    throw new Error("You are not in this game")
  }
  
  // Only the owner can advance turn
  const isOwner = session.owner_user_id === userId

  if (!isOwner) {
    throw new Error("Only the session owner can advance the turn")
  }

  // Skip the current player: hand the turn to the next seat (join order).
  const sessionPlayers = await db.select({ id: players.id }).from(players)
    .where(eq(players.session_id, session_id))
    .orderBy(players.created_at)
  if (sessionPlayers.length > 1) {
    const idx = sessionPlayers.findIndex(p => p.id === session.current_turn_player_id)
    const next = sessionPlayers[(idx + 1) % sessionPlayers.length]
    // A host skip ends the outgoing seat's encounter without granting a victory.
    const [advanced] = await db.update(gameSessions)
      .set({
        current_turn_player_id: next.id,
        story_memory: sql`${gameSessions.story_memory} #- '{explore,combat}'`,
        updated_at: new Date(),
      })
      .where(and(
        eq(gameSessions.id, session_id),
        sql`${gameSessions.current_turn_player_id} IS NOT DISTINCT FROM ${session.current_turn_player_id}::text`,
      )).returning({ id: gameSessions.id })
    if (!advanced) throw new Error("TURN_ALREADY_ADVANCED")
  }

  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id,
    event_type: "system",
    message: `Turn advanced by ${currentPlayer.character_name}`,
  })

  revalidatePath(`/game/${session_id}`)
}

// Check if it's the user's turn
export async function isMyTurn(session_id: string): Promise<boolean> {
  const { id: userId } = await requireSignedInAccount()
  
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))
  
  if (!session) return false
  
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) return false

  // Solo sessions and unclaimed turns are always actionable; otherwise the
  // turn pointer (game_sessions.current_turn_player_id) decides.
  if ((session.max_players ?? 1) <= 1) return true
  return session.current_turn_player_id === null || session.current_turn_player_id === player.id
}

// Get whose turn it is
export async function getCurrentTurnPlayer(session_id: string): Promise<Player | null> {
  await assertSessionAccess(session_id)

  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))
  if (!session?.current_turn_player_id) return null

  const [player] = await db.select().from(players)
    .where(and(
      eq(players.id, session.current_turn_player_id),
      eq(players.session_id, session_id),
    ))
  return player ?? null
}

// Update player connection status
export async function updatePlayerConnection(session_id: string, _isConnected: boolean): Promise<void> {
  const { id: userId } = await requireSignedInAccount()
  
  await db.update(players)
    .set({
      updated_at: new Date(),
    })
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  revalidatePath(`/game/${session_id}`)
}

// Save and leave the game - mark player as disconnected
export async function saveAndLeaveGame(session_id: string): Promise<void> {
  const { id: userId } = await requireSignedInAccount()
  
  // Verify player is in this session
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) {
    throw new Error("You are not a player in this session")
  }
  
  // Log the player leaving
  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id,
    player_id: player.id,
    event_type: "system",
    message: `${player.character_name} has left the game.`,
  })
  
  revalidatePath(`/game/${session_id}`)
  revalidatePath("/")
}

// Mark player as ready/not ready
export async function updatePlayerReady(session_id: string, isReady: boolean): Promise<void> {
  const { id: userId } = await requireSignedInAccount()
  
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) {
    throw new Error("You are not a player in this session")
  }
  
  // Note: We don't have an 'is_ready' column - we could add it if needed
  // For now, just update the lastActivityAt to show the player is active
  await db.update(players)
    .set({
      is_ready: isReady,
      updated_at: new Date(),
    })
    .where(eq(players.id, player.id))
  
  revalidatePath(`/game/${session_id}`)
}

// Pause the game (owner only)
export async function pauseGame(session_id: string): Promise<void> {
  const { id: userId } = await requireSignedInAccount()
  
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  await db.update(gameSessions)
    .set({
      status: "paused",
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, session_id))
  
  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id,
    event_type: "system",
    message: "The game has been paused.",
  })
  
  revalidatePath(`/game/${session_id}`)
}

// Resume the game (owner only)
export async function resumeGame(session_id: string): Promise<void> {
  const { id: userId } = await requireSignedInAccount()
  
  const [session] = await db.select().from(gameSessions)
    .where(and(
      eq(gameSessions.id, session_id),
      eq(gameSessions.owner_user_id, userId)
    ))
  
  if (!session) {
    throw new Error("Session not found or you don't own it")
  }
  
  await db.update(gameSessions)
    .set({
      status: "playing",
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, session_id))
  
  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id,
    event_type: "system",
    message: "The game has resumed!",
  })
  
  revalidatePath(`/game/${session_id}`)
}

// Get game events
const GAME_EVENTS_DEFAULT_LIMIT = 50
const GAME_EVENTS_MAX_LIMIT = 100

export async function getGameEvents(session_id: string, limit = GAME_EVENTS_DEFAULT_LIMIT): Promise<typeof gameEvents.$inferSelect[]> {
  await requireSignedInAccount()
  
  // Verify access
  await getGameSession(session_id)

  const parsedLimit = Number(limit)
  const cappedLimit = Number.isFinite(parsedLimit)
    ? Math.min(GAME_EVENTS_MAX_LIMIT, Math.max(1, Math.floor(parsedLimit)))
    : GAME_EVENTS_DEFAULT_LIMIT
  
  const events = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(desc(gameEvents.created_at))
    .limit(cappedLimit)

  return events.filter((e) => e.event_type !== "moderation_report").reverse()
}

// Add a game event
export async function addGameEvent(
  session_id: string,
  _event_type: string,
  _message: string,
  _diceData?: unknown
): Promise<void> {
  // Client-callable inserts can forge narration and player actions. Session
  // writes stay on the engine path.
  await assertSessionAccess(session_id)
  throw new Error(SESSION_NOT_FOUND)
}
