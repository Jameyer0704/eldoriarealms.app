/**
 * Synthetic identities for the dev-only local play harness.
 * Everything here is a no-op unless isDevHarnessEnabled() is true.
 */
import { randomUUID, createHmac } from "node:crypto"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { session as authSession, user } from "@/lib/db/schema"
import { ensureHarnessLocalSecrets, isDevHarnessEnabled } from "./gate"

export const HARNESS_SIGNED_IN_USER_ID = "dev-harness-signed-in-user"
export const HARNESS_SIGNED_IN_EMAIL = "harness-player@example.test"
export const HARNESS_SESSION_COOKIE = "better-auth.session_token"

/** Same format better-call uses for signed cookies: encodeURIComponent(value + "." + base64(HMAC-SHA256)). */
export function signHarnessCookie(value: string, secret: string): string {
  const sig = createHmac("sha256", secret).update(value, "utf8").digest("base64")
  return encodeURIComponent(value + "." + sig)
}

/** Create (or reuse) the synthetic signed-in user and a fresh Better Auth session row. */
export async function createHarnessSignedInSession(): Promise<{ userId: string; cookieValue: string }> {
  if (!isDevHarnessEnabled()) throw new Error("DEV_HARNESS_DISABLED")
  ensureHarnessLocalSecrets()
  const now = new Date()
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.id, HARNESS_SIGNED_IN_USER_ID))
  if (!existing) {
    await db.insert(user).values({
      id: HARNESS_SIGNED_IN_USER_ID,
      name: "Harness Player",
      email: HARNESS_SIGNED_IN_EMAIL,
      emailVerified: true,
      // Synthetic adult so the normal Mature Mode gate behaves as for an adult account.
      dateOfBirth: new Date("1990-01-01T00:00:00Z"),
      createdAt: now,
      updatedAt: now,
    })
  }
  const token = "harness-" + randomUUID()
  await db.insert(authSession).values({
    id: randomUUID(),
    token,
    userId: HARNESS_SIGNED_IN_USER_ID,
    expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    createdAt: now,
    updatedAt: now,
  })
  const secret = process.env.BETTER_AUTH_SECRET!.trim()
  return { userId: HARNESS_SIGNED_IN_USER_ID, cookieValue: signHarnessCookie(token, secret) }
}

/** Delete every Better Auth session row for the synthetic user (server-side sign-out). */
export async function revokeHarnessSignedInSessions(): Promise<void> {
  if (!isDevHarnessEnabled()) throw new Error("DEV_HARNESS_DISABLED")
  await db.delete(authSession).where(eq(authSession.userId, HARNESS_SIGNED_IN_USER_ID))
}
