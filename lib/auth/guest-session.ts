import "server-only"

import { randomUUID } from "node:crypto"
import { cookies } from "next/headers"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import {
  encodeGuestAcceptCookie,
  GUEST_ACCEPT_COOKIE,
  GUEST_USER_COOKIE,
  verifyGuestAcceptCookie,
} from "@/lib/auth/guest-age-token"
import { ELDORIA_TERMS_VERSION } from "@/lib/legal/eldoria-meta"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
}

function authSecret(): string | null {
  return process.env.BETTER_AUTH_SECRET?.trim() || null
}

function requireAuthSecret(): string {
  const secret = authSecret()
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required for guest sessions")
  return secret
}

export function isGuestEmail(email: string | null | undefined): boolean {
  return typeof email === "string" && email.endsWith("@anonymous.eldoria")
}

/** DB-only guest check for same-request play start (cookies not readable yet after set). */
export async function verifyGuestUserIdForPlay(userId: string): Promise<boolean> {
  if (!userId?.trim()) return false
  const [row] = await db
    .select({ id: user.id, email: user.email, termsVersion: user.termsVersion })
    .from(user)
    .where(eq(user.id, userId))
  if (!row || !isGuestEmail(row.email)) return false
  if (row.termsVersion !== ELDORIA_TERMS_VERSION) return false
  return true
}

export async function readVerifiedGuestId(): Promise<string | null> {
  const secret = authSecret()
  if (!secret) return null
  const jar = await cookies()
  const accept = verifyGuestAcceptCookie(jar.get(GUEST_ACCEPT_COOKIE)?.value, secret)
  if (!accept) return null
  const cookieId = jar.get(GUEST_USER_COOKIE)?.value
  if (cookieId !== accept.guestUserId) return null
  const [row] = await db
    .select({ id: user.id, email: user.email, termsVersion: user.termsVersion })
    .from(user)
    .where(eq(user.id, accept.guestUserId))
  if (!row || !isGuestEmail(row.email)) return null
  if (row.termsVersion !== ELDORIA_TERMS_VERSION) return null
  return row.id
}

export async function ensureGuestUser(): Promise<string> {
  const secret = requireAuthSecret()
  const existing = await readVerifiedGuestId()
  if (existing) return existing

  const guestId = randomUUID()
  const email = `${guestId}@anonymous.eldoria`
  const now = new Date()
  await db.insert(user).values({
    id: guestId,
    email,
    name: "Guest",
    emailVerified: false,
    termsAcceptedAt: now,
    termsVersion: ELDORIA_TERMS_VERSION,
    privacyVersion: LEGAL_VERSIONS.privacy,
    createdAt: now,
    updatedAt: now,
  })

  const jar = await cookies()
  const acceptValue = encodeGuestAcceptCookie(guestId, secret)
  try {
    jar.set(GUEST_USER_COOKIE, guestId, COOKIE_OPTS)
    jar.set(GUEST_ACCEPT_COOKIE, acceptValue, COOKIE_OPTS)
  } catch {
    // Read-only RSC context — caller must set cookies in a Server Action.
  }
  return guestId
}

export async function setGuestCookies(guestId: string): Promise<void> {
  const acceptValue = encodeGuestAcceptCookie(guestId, requireAuthSecret())
  const jar = await cookies()
  jar.set(GUEST_USER_COOKIE, guestId, COOKIE_OPTS)
  jar.set(GUEST_ACCEPT_COOKIE, acceptValue, COOKIE_OPTS)
}

export async function clearGuestCookies(): Promise<void> {
  const jar = await cookies()
  try {
    jar.delete(GUEST_USER_COOKIE)
    jar.delete(GUEST_ACCEPT_COOKIE)
  } catch {
    /* read-only */
  }
}

export async function hasValidGuestAcceptCookie(): Promise<boolean> {
  return (await readVerifiedGuestId()) !== null
}