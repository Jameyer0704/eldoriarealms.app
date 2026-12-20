import { createHmac, timingSafeEqual } from "node:crypto"
import { ELDORIA_TERMS_VERSION } from "@/lib/legal/eldoria-meta"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"

export const GUEST_ACCEPT_COOKIE = "eldoria_guest_accept"
export const GUEST_USER_COOKIE = "eldoria_user_id"

const MAX_AGE_SEC = 60 * 60 * 24 * 365

function guestAcceptPayload(guestUserId: string, termsVersion: string, expiresAtMs: number): string {
  return `${guestUserId}:${termsVersion}:${expiresAtMs}`
}

function signGuestAccept(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("base64url")
}

export function encodeGuestAcceptCookie(
  guestUserId: string,
  secret: string,
  nowMs: number = Date.now(),
  termsVersion: string = ELDORIA_TERMS_VERSION,
): string {
  const exp = nowMs + MAX_AGE_SEC * 1000
  const payload = guestAcceptPayload(guestUserId, termsVersion, exp)
  return `${payload}.${signGuestAccept(payload, secret)}`
}

export function verifyGuestAcceptCookie(
  raw: string | undefined,
  secret: string,
  nowMs: number = Date.now(),
): { guestUserId: string; termsVersion: string } | null {
  if (!raw?.trim()) return null
  // The terms version can itself contain "." (e.g. 2026-12-19-v0.4), so split on
  // the LAST dot: the base64url HMAC signature never contains one.
  const dot = raw.lastIndexOf(".")
  if (dot <= 0) return null
  const payload = raw.slice(0, dot)
  const sig = raw.slice(dot + 1)
  const expected = signGuestAccept(payload, secret)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  const parts = payload.split(":")
  if (parts.length !== 3) return null
  const [guestUserId, termsVersion, expStr] = parts
  const exp = Number(expStr)
  if (!guestUserId || !termsVersion || !Number.isFinite(exp) || nowMs > exp) return null
  if (termsVersion !== ELDORIA_TERMS_VERSION) return null
  return { guestUserId, termsVersion }
}

export function currentGuestLegalVersions() {
  return { terms: ELDORIA_TERMS_VERSION, privacy: LEGAL_VERSIONS.privacy }
}