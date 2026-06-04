import { cookies } from "next/headers"
import { randomUUID } from "crypto"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import { eq } from "drizzle-orm"

const ANON_USER_COOKIE = "eldoria_user_id"
const ANON_USER_NAME_COOKIE = "eldoria_user_name"

/**
 * Anonymous auth system - no sign-up required
 * Automatically creates a persistent anonymous user stored in cookies
 */

// Get or create an anonymous user ID
export async function getUserId(): Promise<string> {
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

// Get current user or null (always returns user for anonymous auth)
export async function getCurrentUser() {
  const userId = await getUserId()
  const [existingUser] = await db.select().from(user).where(eq(user.id, userId))
  return existingUser || null
}

// Require auth - in anonymous mode, this always succeeds
export async function requireAuth() {
  return getCurrentUser()
}

// Get user's display name
export async function getUserName(): Promise<string> {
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
