import { cookies, headers } from "next/headers"
import { randomUUID } from "crypto"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth-server"
import { MATURE_MIN_AGE, isAtLeastAge } from "@/lib/ai/content-mode"

const ANON_USER_COOKIE = "eldoria_user_id"
const ANON_USER_NAME_COOKIE = "eldoria_user_name"

/**
 * Identity resolution:
 * 1. Better Auth session (signed-in account) — takes precedence.
 * 2. Anonymous cookie user (guest) — legacy flow, kept so invite links and
 *    guest play work without an account. Guests can claim their games on
 *    sign-up via claimGuestGames().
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

// Get the current user id: signed-in account if present, else get-or-create
// an anonymous guest user.
export async function getUserId(): Promise<string> {
  const session = await getAuthSession()
  if (session?.user?.id) return session.user.id

  const cookieStore = await cookies()
  let userId = cookieStore.get(ANON_USER_COOKIE)?.value

  if (!userId) {
    // Generate new anonymous user
    userId = randomUUID()

    // Create user in database
    await db.insert(user).values({
      id: userId,
      name: `Adventurer-${userId.slice(0, 6)}`,
      email: `${userId}@anonymous.eldoria`,
      emailVerified: false,
    }).onConflictDoNothing()

    // Persist the anonymous id in a cookie. cookies().set() throws during a
    // Server Component render (it's only allowed in a Server Action or Route
    // Handler), so make it best-effort: the id is already saved in the DB, and
    // the cookie is written on the next action/route-handler request.
    try {
      cookieStore.set(ANON_USER_COOKIE, userId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 365, // 1 year
        path: "/",
      })
    } catch {
      // Read-only (RSC) context — cookie will be set on the next mutation.
    }
  } else {
    // Ensure user exists in DB (may have been cleared)
    const [existingUser] = await db.select().from(user).where(eq(user.id, userId))
    if (!existingUser) {
      await db.insert(user).values({
        id: userId,
        name: `Adventurer-${userId.slice(0, 6)}`,
        email: `${userId}@anonymous.eldoria`,
        emailVerified: false,
      }).onConflictDoNothing()
    }
  }

  return userId
}

// Get current user row (account or guest), or null.
export async function getCurrentUser() {
  const userId = await getUserId()
  const [existingUser] = await db.select().from(user).where(eq(user.id, userId))
  return existingUser || null
}

// Require auth - guests are still permitted (they get an anonymous identity).
export async function requireAuth() {
  return getCurrentUser()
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

/** Clear the anonymous-identity cookies (after games are claimed). */
export async function clearAnonCookies(): Promise<void> {
  const cookieStore = await cookies()
  try {
    cookieStore.delete(ANON_USER_COOKIE)
    cookieStore.delete(ANON_USER_NAME_COOKIE)
  } catch {
    // Read-only (RSC) context.
  }
}
