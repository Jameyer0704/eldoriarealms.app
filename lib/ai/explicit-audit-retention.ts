/** Law-bot ship condition: retain Mature Mode opt-in and generation audit logs for five years. */
export const MATURE_AUDIT_LOG_RETENTION_YEARS = 5

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Whole UTC days in the retention window (365.25-day years). */
export const MATURE_AUDIT_LOG_RETENTION_DAYS = Math.round(
  MATURE_AUDIT_LOG_RETENTION_YEARS * 365.25,
)

export function matureAuditRetentionMs(): number {
  return MATURE_AUDIT_LOG_RETENTION_DAYS * MS_PER_DAY
}

function toTimestamp(input: Date | string): number {
  if (input instanceof Date) return input.getTime()
  const parsed = Date.parse(input)
  if (Number.isNaN(parsed)) {
    throw new Error("matureAudit: invalid timestamp")
  }
  return parsed
}

/**
 * True when an audit row is older than the retention window and may be purged.
 * Immutable rows younger than the window must be kept.
 */
export function isMatureAuditLogEligibleForPurge(
  acceptedAtUtc: Date | string,
  now: Date = new Date(),
): boolean {
  const ageMs = now.getTime() - toTimestamp(acceptedAtUtc)
  return ageMs >= matureAuditRetentionMs()
}