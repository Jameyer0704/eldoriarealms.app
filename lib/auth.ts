import { cookies, headers } from "next/headers"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth-server"
import { MATURE_MIN_AGE, isAtLeastAge } from "@/lib/ai/content-mode"
import {
  readVerifiedGuestId,
  clearGuestCookies,
  verifyGuestUserIdForPlay,
} from "@/lib/auth/guest-session"
import { readPlayUserBootstrap } from "@/lib/auth/play-user-store"
import { GUEST_PLAY_COOKIE } from "@/lib/auth/guest-play-cookie"
import { verifyGuestPlayCookieTicket } from "@/lib/auth/guest-play-ticket"

const ANON_USER_COOKIE = "eldoria_user_id"
const ANON_USER_NAME_COOKIE = "eldoria_user_name"

/**
 * Identity resolution:
 * 1. Better Auth session (signed-in account).
 * 2. Attested guest cookie (@anonymous.eldoria) for solo play only.
 */

/** The Better Auth session, or null for guests. */
export async function getAuthSession() {
  try {
    return await auth.api.getSession({ headers: await headers() })
  } catch {
    return null
  }
}

/** True when the current request has no signed-in account. */
export async function isGuest(): Promise<boolean> {
  return (await getAuthSession()) === null
}

/** The anonymous-cookie user id, if any (does not create one). */
export async function getAnonUserId(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(ANON_USER_COOKIE)?.value ?? null
}

export class AuthRequiredError extends Error {
  constructor() {
    super("AUTH_REQUIRED")
    this.name = "AuthRequiredError"
  }
}

/** Signed-in Better Auth user only (billing, mature mode, party, portraits). */
export async function requireAccountUser(): Promise<{ id: string }> {
  const session = await getAuthSession()
  if (!session?.user?.id) throw new AuthRequiredError()
  return { id: session.user.id }
}

export type RequirePlayUserOptions = {
  /** Guest id from the same server action right after attestation; skips cookie read. */
  attestedGuestUserId?: string
}

/** Signed-in account or attested guest for solo play. */
export async function requirePlayUser(options?: RequirePlayUserOptions): Promise<{ id: string }> {
  const session = await getAuthSession()
  if (session?.user?.id) return { id: session.user.id }
  const attested =
    options?.attestedGuestUserId?.trim() ?? readPlayUserBootstrap()?.attestedGuestUserId?.trim()
  if (attested && (await verifyGuestUserIdForPlay(attested))) {
    return { id: attested }
  }
  const guestId = await readVerifiedGuestId()
  if (guestId) return { id: guestId }
  const playCookieGuestId = await readGuestPlayCookieUserId()
  if (playCookieGuestId) return { id: playCookieGuestId }
  throw new AuthRequiredError()
}

async function readGuestPlayCookieUserId(): Promise<string | null> {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  if (!secret) return null
  const jar = await cookies()
  const verified = verifyGuestPlayCookieTicket(jar.get(GUEST_PLAY_COOKIE)?.value, secret)
  if (!verified) return null
  if (!(await verifyGuestUserIdForPlay(verified.guestUserId))) return null
  return verified.guestUserId
}

/**
 * Play gate for engine actions: signed-in id or attested guest id.
 * Stream C keeps calling this from game-engine-actions.ts.
 */
export async function requireSignedInAccount(): Promise<{ id: string }> {
  return requirePlayUser()
}

export async function getUserId(): Promise<string> {
  return (await requirePlayUser()).id
}

// Get current user row (account or guest), or null.
export async function getCurrentUser() {
  try {
    const userId = await getUserId()
    const [existingUser] = await db.select().from(user).where(eq(user.id, userId))
    return existingUser || null
  } catch {
    return null
  }
}

export async function requireAuth() {
  const { id } = await requirePlayUser()
  const [existingUser] = await db.select().from(user).where(eq(user.id, id))
  if (!existingUser) throw new AuthRequiredError()
  return existingUser
}

// Get user's display name
export async function getUserName(): Promise<string> {
  const session = await getAuthSession()
  if (session?.user?.name) return session.user.name

  const cookieStore = await cookies()
  const name = cookieStore.get(ANON_USER_NAME_COOKIE)?.value
  if (name) return name

  const currentUser = await getCurrentUser()
  return currentUser?.name || "Adventurer"
}

// Set user's display name
export async function setUserName(name: string): Promise<void> {
  const cookieStore = await cookies()
  const userId = await getUserId()

  // Update in database
  await db.update(user)
    .set({ name, updatedAt: new Date() })
    .where(eq(user.id, userId))

  // Also store in cookie for fast access (best-effort; see getUserId).
  try {
    cookieStore.set(ANON_USER_NAME_COOKIE, name, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    })
  } catch {
    // Read-only (RSC) context.
  }
}

/**
 * Server-side age gate: true only for signed-in accounts with an attested
 * date of birth at least MATURE_MIN_AGE years ago. Guests and unattested
 * accounts are never adult — explicit narration requires that attestation.
 */
export async function isAdultUserId(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ dateOfBirth: user.dateOfBirth })
    .from(user)
    .where(eq(user.id, userId))
  if (!row?.dateOfBirth) return false
  return isAtLeastAge(row.dateOfBirth, MATURE_MIN_AGE)
}

export async function isAdultAccount(): Promise<boolean> {
  const session = await getAuthSession()
  if (!session?.user?.id) return false
  return isAdultUserId(session.user.id)
}

/** Clear anonymous guest cookies (after games are claimed or guest tale deleted). */
export async function clearAnonCookies(): Promise<void> {
  const cookieStore = await cookies()
  try {
    cookieStore.delete(ANON_USER_COOKIE)
    cookieStore.delete(ANON_USER_NAME_COOKIE)
  } catch {
    // Read-only (RSC) context.
  }
  await clearGuestCookies()
}