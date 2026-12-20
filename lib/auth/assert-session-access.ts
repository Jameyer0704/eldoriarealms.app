import "server-only"

import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import { AuthRequiredError, requirePlayUser } from "@/lib/auth"
import { isGuestEmail } from "@/lib/auth/guest-session"
import { user } from "@/lib/db/schema"

export const SESSION_NOT_FOUND = "SESSION_NOT_FOUND"

export class SessionNotFoundError extends Error {
  constructor() {
    super(SESSION_NOT_FOUND)
    this.name = "SessionNotFoundError"
  }
}

export type SessionAccessRole = "owner" | "seat" | "guest_owner"

/**
 * Pure membership test used by the async helper and unit tests.
 * Anonymous callers (no user id) never match.
 */
export function sessionAccessRole(input: {
  userId: string | null | undefined
  ownerUserId: string | null | undefined
  hasSeat: boolean
  callerIsGuest: boolean
}): SessionAccessRole | null {
  const userId = input.userId?.trim() ?? ""
  if (!userId) return null
  if (input.ownerUserId && input.ownerUserId === userId) {
    return input.callerIsGuest ? "guest_owner" : "owner"
  }
  if (input.hasSeat) return "seat"
  return null
}

async function callerIsVerifiedGuest(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  return isGuestEmail(row?.email)
}

/**
 * The caller must be the session owner, a seated multiplayer member, or the
 * guest whose verified play identity owns that session. Missing sessions and
 * strangers both surface as not-found so event/memory payloads stay hidden.
 */
export async function assertSessionAccess(sessionId: string): Promise<{
  userId: string
  role: SessionAccessRole
}> {
  const id = sessionId?.trim() ?? ""
  if (!id) throw new SessionNotFoundError()

  let userId: string
  try {
    userId = (await requirePlayUser()).id
  } catch (err) {
    if (err instanceof AuthRequiredError) throw new SessionNotFoundError()
    throw err
  }

  const [session] = await db
    .select({
      id: gameSessions.id,
      owner_user_id: gameSessions.owner_user_id,
    })
    .from(gameSessions)
    .where(eq(gameSessions.id, id))
    .limit(1)

  if (!session) throw new SessionNotFoundError()

  const guest = await callerIsVerifiedGuest(userId)
  const ownerRole = sessionAccessRole({
    userId,
    ownerUserId: session.owner_user_id,
    hasSeat: false,
    callerIsGuest: guest,
  })
  if (ownerRole) return { userId, role: ownerRole }

  const [seat] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.session_id, id), eq(players.user_id, userId)))
    .limit(1)

  const role = sessionAccessRole({
    userId,
    ownerUserId: session.owner_user_id,
    hasSeat: Boolean(seat),
    callerIsGuest: guest,
  })
  if (!role) throw new SessionNotFoundError()
  return { userId, role }
}
