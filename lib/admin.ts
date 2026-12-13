import "server-only"
import { and, count, desc, eq, gte, inArray, notLike, sql } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { user, subscription, aiAuditLog, gameSessions, gameEvents, affiliatePayouts } from "@/lib/db/schema"
import { getAuthSession } from "@/lib/auth"
import { getPlan, monthStartUtc } from "@/lib/billing/plans"
import { loadDailySpendView, type DailySpendView } from "@/lib/billing/spend-breaker"

/** True when the signed-in user has the admin role. */
export async function isAdmin(): Promise<boolean> {
  const session = await getAuthSession()
  if (!session?.user?.id) return false
  const [row] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, session.user.id))
  return row?.role === "admin"
}

export interface AdminStats {
  registeredUsers: number
  guestUsers: number
  newUsers7d: number
  activeSubscriptions: { plan: string; count: number }[]
  mrrUsd: number
  aiTurnsThisMonth: number
  aiTurnsToday: number
  totalSessions: number
  activeSessions: number
  recentUsers: { id: string; name: string; email: string; createdAt: Date; role: string }[]
  recentSubscriptions: { plan: string; status: string; periodEnd: Date | null; email: string | null }[]
  /** AI usage this month split by surface and token volume (cost report). */
  aiUsageByKind: { kind: string; calls: number; promptTokens: number; completionTokens: number }[]
  /** AI calls this month per content mode + model (mature grok-4 vs grok-3). */
  aiUsageByModel: { model: string; calls: number; promptTokens: number; completionTokens: number }[]
}

export async function getAdminStats(): Promise<AdminStats> {
  const now = new Date()
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))

  const [
    [registered],
    [guests],
    [recent7],
    subsByPlan,
    [turnsMonth],
    [turnsToday],
    [sessionsTotal],
    [sessionsActive],
    recentUsers,
    recentSubs,
    usageByKind,
    usageByModel,
  ] = await Promise.all([
    db.select({ n: count() }).from(user).where(notLike(user.email, "%@anonymous.eldoria")),
    db.select({ n: count() }).from(user).where(sql`${user.email} LIKE '%@anonymous.eldoria'`),
    db.select({ n: count() }).from(user).where(and(notLike(user.email, "%@anonymous.eldoria"), gte(user.createdAt, sevenDaysAgo))),
    db
      .select({ plan: subscription.plan, n: count() })
      .from(subscription)
      .where(inArray(subscription.status, ["active", "trialing"]))
      .groupBy(subscription.plan),
    db.select({ n: count() }).from(aiAuditLog).where(gte(aiAuditLog.created_at, monthStartUtc(now))),
    db.select({ n: count() }).from(aiAuditLog).where(gte(aiAuditLog.created_at, dayStart)),
    db.select({ n: count() }).from(gameSessions),
    db.select({ n: count() }).from(gameSessions).where(eq(gameSessions.status, "playing")),
    db
      .select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt, role: user.role })
      .from(user)
      .where(notLike(user.email, "%@anonymous.eldoria"))
      .orderBy(desc(user.createdAt))
      .limit(8),
    db
      .select({
        plan: subscription.plan,
        status: subscription.status,
        periodEnd: subscription.periodEnd,
        email: user.email,
      })
      .from(subscription)
      .leftJoin(user, eq(subscription.referenceId, user.id))
      .orderBy(desc(subscription.periodEnd))
      .limit(8),
    db
      .select({
        kind: aiAuditLog.kind,
        calls: count(),
        promptTokens: sql<number>`coalesce(sum(${aiAuditLog.prompt_tokens}), 0)::int`,
        completionTokens: sql<number>`coalesce(sum(${aiAuditLog.completion_tokens}), 0)::int`,
      })
      .from(aiAuditLog)
      .where(gte(aiAuditLog.created_at, monthStartUtc(now)))
      .groupBy(aiAuditLog.kind),
    db
      .select({
        model: sql<string>`coalesce(${aiAuditLog.model_name}, 'unknown')`,
        calls: count(),
        promptTokens: sql<number>`coalesce(sum(${aiAuditLog.prompt_tokens}), 0)::int`,
        completionTokens: sql<number>`coalesce(sum(${aiAuditLog.completion_tokens}), 0)::int`,
      })
      .from(aiAuditLog)
      .where(gte(aiAuditLog.created_at, monthStartUtc(now)))
      .groupBy(sql`coalesce(${aiAuditLog.model_name}, 'unknown')`),
  ])

  const mrrUsd = subsByPlan.reduce((acc, row) => {
    const plan = getPlan(row.plan)
    return acc + (plan ? plan.priceUsd * row.n : 0)
  }, 0)

  return {
    registeredUsers: registered?.n ?? 0,
    guestUsers: guests?.n ?? 0,
    newUsers7d: recent7?.n ?? 0,
    activeSubscriptions: subsByPlan.map((r) => ({ plan: r.plan, count: r.n })),
    mrrUsd,
    aiTurnsThisMonth: turnsMonth?.n ?? 0,
    aiTurnsToday: turnsToday?.n ?? 0,
    totalSessions: sessionsTotal?.n ?? 0,
    activeSessions: sessionsActive?.n ?? 0,
    recentUsers,
    recentSubscriptions: recentSubs,
    aiUsageByKind: usageByKind,
    aiUsageByModel: usageByModel,
  }
}

export interface OperatorKpis {
  activeSessions24h: number
  newSignups24h: number
  openReports: number
  pendingPayouts: number
  spend: DailySpendView
}

export async function loadOperatorKpis(now = new Date()): Promise<OperatorKpis> {
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  const [[active], [signups], [reports], [payouts], spend] = await Promise.all([
    db
      .select({ n: sql<number>`count(distinct ${gameEvents.session_id})::int` })
      .from(gameEvents)
      .where(gte(gameEvents.created_at, cutoff)),
    db
      .select({ n: count() })
      .from(user)
      .where(and(notLike(user.email, "%@anonymous.eldoria"), gte(user.createdAt, cutoff))),
    db
      .select({ n: count() })
      .from(gameEvents)
      .where(eq(gameEvents.event_type, "moderation_report")),
    db
      .select({ n: count() })
      .from(affiliatePayouts)
      .where(eq(affiliatePayouts.status, "pending_approval")),
    loadDailySpendView(now),
  ])
  return {
    activeSessions24h: Number(active?.n ?? 0),
    newSignups24h: Number(signups?.n ?? 0),
    openReports: Number(reports?.n ?? 0),
    pendingPayouts: Number(payouts?.n ?? 0),
    spend,
  }
}
