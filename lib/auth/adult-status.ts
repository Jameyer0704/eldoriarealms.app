import { MATURE_MIN_AGE, isAtLeastAge } from "@/lib/ai/content-mode"

export type AdultGateStatus =
  | { kind: "sign_in_required" }
  | { kind: "needs_dob" }
  | { kind: "underage" }
  | { kind: "verified_adult" }
  | { kind: "error"; message: string }

/** Pure resolver for age-gate UI (signed-in account + stored DOB). */
export function resolveAdultGateStatus(params: {
  userId: string | null | undefined
  dateOfBirth: Date | null | undefined
  minAge?: number
}): AdultGateStatus {
  if (!params.userId) return { kind: "sign_in_required" }
  if (!params.dateOfBirth) return { kind: "needs_dob" }
  if (!isAtLeastAge(params.dateOfBirth, Math.max(MATURE_MIN_AGE, params.minAge ?? MATURE_MIN_AGE))) {
    return { kind: "underage" }
  }
  return { kind: "verified_adult" }
}

export function adultGateToLegacy(status: AdultGateStatus): {
  signedIn: boolean
  adult: boolean
  dobSet: boolean
} {
  switch (status.kind) {
    case "sign_in_required":
      return { signedIn: false, adult: false, dobSet: false }
    case "needs_dob":
      return { signedIn: true, adult: false, dobSet: false }
    case "underage":
      return { signedIn: true, adult: false, dobSet: true }
    case "verified_adult":
      return { signedIn: true, adult: true, dobSet: true }
    case "error":
      return { signedIn: false, adult: false, dobSet: false }
  }
}

export const ADULT_STATUS_CLIENT_TIMEOUT_MS = 12_000
export const AUTH_SESSION_LOOKUP_TIMEOUT_MS = 8_000