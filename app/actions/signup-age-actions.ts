"use server"

import { setSignupAgeAttestation } from "@/lib/auth/signup-age-attestation"
import { UNDER13_SIGNUP_MESSAGE } from "@/lib/auth/signup-age"
import { deleteGuestTale } from "@/app/actions/auth-actions"

export async function attestSignupAge(dobIso: string) {
  const result = await setSignupAgeAttestation(dobIso)
  if (!result.ok && result.message === UNDER13_SIGNUP_MESSAGE) {
    try {
      await deleteGuestTale()
    } catch {
      // Consent-row cleanup is best-effort; still show the age gate message.
    }
  }
  return result
}