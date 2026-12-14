"use server"

import { setSignupAgeAttestation } from "@/lib/auth/signup-age-attestation"

export async function attestSignupAge(dobIso: string) {
  return setSignupAgeAttestation(dobIso)
}