// Date inputs and persisted birthdays represent a calendar day at midnight UTC.
// Never convert a birthday to the server's local time or guess a date from a timestamp.
function validBirthday(dob: Date, now: Date): boolean {
  return dob instanceof Date && now instanceof Date &&
    Number.isFinite(now.getTime()) && dob.getTime() % 86_400_000 === 0 &&
    dob <= now && dob.getUTCFullYear() >= now.getUTCFullYear() - 120
}

export function parseBirthday(raw: unknown, now = new Date()): Date | null {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null
  const dob = new Date(raw)
  // JavaScript rolls some impossible dates forward into the following month.
  return validBirthday(dob, now) && dob.toISOString().slice(0, 10) === raw ? dob : null
}

export function isAtLeastAge(dob: Date, years: number, now = new Date()): boolean {
  if (!Number.isSafeInteger(years) || years <= 0 || !validBirthday(dob, now)) return false
  const elapsed = now.getUTCFullYear() - dob.getUTCFullYear()
  if (elapsed !== years) return elapsed > years
  // Feb 29 is reached on March 1 in a non-leap year.
  return now.getUTCMonth() > dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() >= dob.getUTCDate())
}
