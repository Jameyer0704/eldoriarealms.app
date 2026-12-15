import { isAtLeastAge } from "@/lib/auth/calendar-age"
export { parseBirthday as parseSignupDateOfBirth } from "@/lib/auth/calendar-age"

/** Sign-up requires a valid birthday establishing age 13 or older. */
export function isUnder13(dateOfBirth: Date, now: Date = new Date()): boolean {
  return !isAtLeastAge(dateOfBirth, 13, now)
}

export const UNDER13_SIGNUP_MESSAGE = "Eldoria is for players 13 and older."

export const SIGNUP_AGE_BLOCKED_SESSION_KEY = "eldoria_signup_age_blocked"