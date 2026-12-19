export function anonymousSessionIsPrunable(input: {
  email: string
  status: "waiting" | "playing" | "paused" | "finished"
  updatedAt: Date
  now: Date
  hasRevenueLedger: boolean
  hasActiveSubscription: boolean
}): boolean {
  const fourteenDays = 14 * 24 * 60 * 60 * 1000
  return (
    input.email.endsWith("@anonymous.eldoria") &&
    (input.status === "waiting" || input.status === "finished") &&
    input.updatedAt.getTime() <= input.now.getTime() - fourteenDays &&
    !input.hasRevenueLedger &&
    !input.hasActiveSubscription
  )
}

export function anonymousAuditIsPrunable(input: {
  email: string
  createdAt: Date
  now: Date
  hasRevenueLedger: boolean
  hasAffiliateReferral: boolean
}): boolean {
  const thirtyDays = 30 * 24 * 60 * 60 * 1000
  return (
    input.email.endsWith("@anonymous.eldoria") &&
    input.createdAt.getTime() <= input.now.getTime() - thirtyDays &&
    !input.hasRevenueLedger &&
    !input.hasAffiliateReferral
  )
}

export function retentionStatements(): { name: string; sql: string }[] {
  return [
    {
      name: "finished_events",
      sql: `DELETE FROM game_events USING game_sessions s
WHERE game_events.session_id = s.id
  AND s.status = 'finished'
  AND game_events.created_at < now() - interval '30 days'`,
    },
    {
      name: "expired_invites",
      sql: `DELETE FROM session_invites WHERE expires_at < now() - interval '7 days'`,
    },
    {
      name: "rate_windows",
      sql: `DELETE FROM rate_limits WHERE window_start < now() - interval '1 hour'`,
    },
    {
      name: "stale_anonymous_sessions",
      sql: `DELETE FROM game_sessions
WHERE id IN (
  SELECT s.id
  FROM game_sessions s
  JOIN "user" u ON u.id = s.owner_user_id
  WHERE u.email LIKE '%@anonymous.eldoria'
    AND s.status IN ('waiting', 'finished')
    AND s.updated_at < now() - interval '14 days'
    AND NOT EXISTS (
      SELECT 1 FROM billing_revenue_ledger l WHERE l.user_id = u.id
    )
    AND NOT EXISTS (
      SELECT 1 FROM subscription sub
      WHERE sub."referenceId" = u.id
        AND sub.status IN ('active', 'trialing')
    )
)`,
    },
    {
      name: "stale_anonymous_audit",
      sql: `DELETE FROM ai_audit_log
WHERE created_at < now() - interval '30 days'
  AND user_id IN (
    SELECT u.id FROM "user" u
    WHERE u.email LIKE '%@anonymous.eldoria'
      AND NOT EXISTS (
        SELECT 1 FROM billing_revenue_ledger l WHERE l.user_id = u.id
      )
      AND NOT EXISTS (
        SELECT 1 FROM affiliate_referrals r WHERE r.referred_user_id = u.id
      )
  )`,
    },
    {
      name: "guest_ip_turns",
      sql: `DELETE FROM guest_ip_turns WHERE utc_day < (current_date AT TIME ZONE 'UTC')::date - interval '30 days'`,
    },
  ]
}