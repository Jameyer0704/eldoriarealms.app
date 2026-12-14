/** Players must be 13+ (COPPA). Under-13 sign-up is blocked with no data stored. */
export function isUnder13(dateOfBirth: Date, now: Date = new Date()): boolean {
  const thirteenth = new Date(now)
  thirteenth.setFullYear(thirteenth.getFullYear() - 13)
  return dateOfBirth > thirteenth
}

export function parseSignupDateOfBirth(raw: string): Date | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const dob = new Date(trimmed)
  if (Number.isNaN(dob.getTime())) return null
  const now = new Date()
  const oldest = new Date(now.getFullYear() - 120, 0, 1)
  if (dob > now || dob < oldest) return null
  return dob
}

export const UNDER13_SIGNUP_MESSAGE = "Eldoria is for players 13 and older."

export const SIGNUP_AGE_BLOCKED_SESSION_KEY = "eldoria_signup_age_blocked"