import { createHmac, timingSafeEqual } from "node:crypto"
import { isUnder13, parseSignupDateOfBirth } from "@/lib/auth/signup-age"

export const SIGNUP_AGE_ATTEST_COOKIE = "eldoria_signup_age_attest"

/** Single colon delimiter; DOB is stored as epoch ms so ISO colons cannot break parsing. */
export function signupAgeAttestationPayload(dob: Date, expiresAtMs: number): string {
  return `${dob.getTime()}:${expiresAtMs}`
}

export function parseSignupAgeAttestationPayload(
  payload: string,
  nowMs: number = Date.now(),
): Date | null {
  const idx = payload.lastIndexOf(":")
  if (idx <= 0) return null
  const dobMs = Number(payload.slice(0, idx))
  const exp = Number(payload.slice(idx + 1))
  if (!Number.isFinite(dobMs) || !Number.isFinite(exp) || nowMs > exp) return null
  const dob = new Date(dobMs)
  if (Number.isNaN(dob.getTime())) return null
  return dob
}

export function signSignupAgeAttestation(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("base64url")
}

export function verifySignupAgeAttestationToken(
  raw: string | undefined,
  secret: string,
  nowMs: number = Date.now(),
): Date | null {
  if (!raw?.trim()) return null
  const dot = raw.indexOf(".")
  if (dot <= 0) return null
  const payload = raw.slice(0, dot)
  const sig = raw.slice(dot + 1)
  const expected = signSignupAgeAttestation(payload, secret)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  const dob = parseSignupAgeAttestationPayload(payload, nowMs)
  if (!dob || isUnder13(dob, new Date(nowMs))) return null
  return dob
}

export function encodeSignupAgeAttestationCookie(
  dobIso: string,
  secret: string,
  nowMs: number = Date.now(),
  maxAgeSec: number,
): string | null {
  const dob = parseSignupDateOfBirth(dobIso, new Date(nowMs))
  if (!dob || isUnder13(dob, new Date(nowMs))) return null
  const exp = nowMs + maxAgeSec * 1000
  const payload = signupAgeAttestationPayload(dob, exp)
  return `${payload}.${signSignupAgeAttestation(payload, secret)}`
}