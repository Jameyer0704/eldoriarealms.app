/** UTC calendar day key `YYYY-MM-DD`. */
export function utcDayKey(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, "0")
  const d = String(date.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

function previousUtcDayKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number)
  const prev = new Date(Date.UTC(y, m - 1, d - 1))
  return utcDayKey(prev)
}

/** Consecutive UTC days with at least one turn, ending today or yesterday. */
export function consecutiveUtcStreak(
  playDays: string[],
  now: Date = new Date(),
): { count: number; continuesToday: boolean } {
  const valid = new Set(playDays.filter((k) => DAY_KEY.test(k)))
  const today = utcDayKey(now)
  const continuesToday = valid.has(today)
  let cursor: string | null = continuesToday ? today : utcDayKey(new Date(now.getTime() - 86_400_000))
  if (!valid.has(cursor)) {
    return { count: 0, continuesToday: false }
  }
  let count = 0
  while (cursor && valid.has(cursor)) {
    count += 1
    cursor = previousUtcDayKey(cursor)
  }
  return { count, continuesToday }
}