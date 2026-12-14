import "server-only"

import { cookies } from "next/headers"
import { isUnder13, parseSignupDateOfBirth, UNDER13_SIGNUP_MESSAGE } from "@/lib/auth/signup-age"
import {
  encodeSignupAgeAttestationCookie,
  SIGNUP_AGE_ATTEST_COOKIE,
  verifySignupAgeAttestationToken,
} from "@/lib/auth/signup-age-attestation-token"

const MAX_AGE_SEC = 30 * 60

function attestationSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim()
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required for signup age attestation")
  return secret
}

export async function setSignupAgeAttestation(dobIso: string): Promise<
  | { ok: true }
  | { ok: false; message: string }
> {
  const dob = parseSignupDateOfBirth(dobIso)
  if (!dob) return { ok: false, message: "Enter a valid date of birth." }
  if (isUnder13(dob)) return { ok: false, message: UNDER13_SIGNUP_MESSAGE }

  const value = encodeSignupAgeAttestationCookie(dobIso, attestationSecret(), Date.now(), MAX_AGE_SEC)
  if (!value) return { ok: false, message: UNDER13_SIGNUP_MESSAGE }

  const jar = await cookies()
  jar.set(SIGNUP_AGE_ATTEST_COOKIE, value, {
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
  return verifySignupAgeAttestationToken(jar.get(SIGNUP_AGE_ATTEST_COOKIE)?.value, attestationSecret())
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
}

export async function clearSignupAgeAttestation(): Promise<void> {
  const jar = await cookies()
  jar.delete(SIGNUP_AGE_ATTEST_COOKIE)
}