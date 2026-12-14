import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { isUnder13, parseSignupDateOfBirth, UNDER13_SIGNUP_MESSAGE } from "@/lib/auth/signup-age"

const COOKIE_NAME = "eldoria_signup_age_attest"
const MAX_AGE_SEC = 15 * 60

function attestationSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required for signup age attestation")
  return secret
}

function signPayload(payload: string): string {
  return createHmac("sha256", attestationSecret()).update(payload, "utf8").digest("base64url")
}

function parseCookieValue(raw: string | undefined): Date | null {
  if (!raw?.trim()) return null
  const [payload, sig] = raw.split(".")
  if (!payload || !sig) return null
  const expected = signPayload(payload)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  const [dobIso, expStr] = payload.split(":")
  const exp = Number(expStr)
  if (!dobIso || !Number.isFinite(exp) || Date.now() > exp) return null
  return parseSignupDateOfBirth(dobIso)
}

export async function setSignupAgeAttestation(dobIso: string): Promise<
  | { ok: true }
  | { ok: false; message: string }
> {
  const dob = parseSignupDateOfBirth(dobIso)
  if (!dob) return { ok: false, message: "Enter a valid date of birth." }
  if (isUnder13(dob)) return { ok: false, message: UNDER13_SIGNUP_MESSAGE }
  const exp = Date.now() + MAX_AGE_SEC * 1000
  const payload = `${dob.toISOString()}:${exp}`
  const value = `${payload}.${signPayload(payload)}`
  const jar = await cookies()
  jar.set(COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE_SEC,
    path: "/",
  })
  return { ok: true }
}

export async function readSignupAgeAttestation(): Promise<Date | null> {
  const jar = await cookies()
  return parseCookieValue(jar.get(COOKIE_NAME)?.value)
}

export async function requireSignupAgeAttestationForCreate(email: string | undefined): Promise<void> {
  const normalized = email?.trim().toLowerCase() ?? ""
  if (normalized.endsWith("@anonymous.eldoria") || normalized.endsWith("@users.eldoria.app")) {
    return
  }
  const dob = await readSignupAgeAttestation()
  if (!dob) {
    throw new Error("Complete age verification before creating an account.")
  }
  if (isUnder13(dob)) {
    throw new Error(UNDER13_SIGNUP_MESSAGE)
  }
}

export async function clearSignupAgeAttestation(): Promise<void> {
  const jar = await cookies()
  jar.delete(COOKIE_NAME)
}