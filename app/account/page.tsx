import { redirect } from "next/navigation"
import { authSwitchHref } from "@/lib/auth-return-path"
import { eq, sql } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameSessions, user } from "@/lib/db/schema"
import { buildAdventurerStats, ownedCampaignFromRow } from "@/lib/game/campaign-stats"
import { getUserTier, checkAiQuota, getActiveSubscription } from "@/lib/billing/quota"
import { getPlan } from "@/lib/billing/plans"
import { isAnnualSubscriptionPlan } from "@/lib/billing/plan-ids"
import { QuietLink } from "@/components/ui/quiet-link"
import { isAtLeastAge, MATURE_MIN_AGE } from "@/lib/ai/content-mode"
import { getUserLegalAcceptanceStatus } from "@/lib/legal/acceptance"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { SiteFooter } from "@/components/legal/site-footer"
import { loadAccountMilestones } from "@/app/actions/milestone-actions"
import { AccountClient } from "./account-client"

export const dynamic = "force-dynamic"
export const metadata = {
  title: "Account — Eldoria",
  robots: { index: false, follow: false },
}

export default async function AccountPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect(authSwitchHref("login", "/account"))

  const userId = session.user.id
  const [tier, quota, sub, [userRow], milestones] = await Promise.all([
    getUserTier(userId),
    checkAiQuota(userId),
    getActiveSubscription(userId),
    db
      .select({
        role: user.role,
        dateOfBirth: user.dateOfBirth,
        emailVerified: user.emailVerified,
        matureOptIn: user.matureOptIn,
      })
      .from(user)
      .where(eq(user.id, userId)),
    loadAccountMilestones(),
  ])

  const ownedRows = await db
    .select({
      id: gameSessions.id,
      name: gameSessions.name,
      status: gameSessions.status,
      updated_at: gameSessions.updated_at,
      story_memory: gameSessions.story_memory,
      turnCount: sql<number>`(
        select count(*)::int
        from game_events
        where game_events.session_id = ${gameSessions.id}
          and game_events.event_type = 'player_action'
      )`,
    })
    .from(gameSessions)
    .where(eq(gameSessions.owner_user_id, userId))

  const adventurerStats = buildAdventurerStats({
    campaigns: ownedRows.map((row) =>
      ownedCampaignFromRow({
        id: row.id,
        name: row.name,
        status: row.status,
        updatedAt: row.updated_at,
        storyMemory: row.story_memory,
        turnCount: row.turnCount ?? 0,
      }),
    ),
    unlockedMilestones: milestones.filter((row) => row.unlocked).length,
  })
  const continueCampaign = [...ownedRows]
    .filter((row) => row.status !== "finished")
    .sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime())[0]
  const talePrimaryHref = continueCampaign ? `/game/${continueCampaign.id}` : "/"
  const talePrimaryLabel = continueCampaign ? "Continue your tale" : "Begin a tale"

  const plan = tier === "free" ? null : getPlan(tier)
  const isAdmin = userRow?.role === "admin"
  const adult = !!userRow?.dateOfBirth && isAtLeastAge(userRow.dateOfBirth, MATURE_MIN_AGE)
  let legalStatus: LegalAcceptanceStatus = "unavailable"
  try {
    legalStatus = await getUserLegalAcceptanceStatus(userId)
  } catch {
    legalStatus = "unavailable"
  }

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto min-w-0 max-w-xl space-y-6 overflow-x-hidden px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <div className="flex min-w-0 flex-wrap gap-4">
          <QuietLink href="/">Lobby</QuietLink>
          <QuietLink href="/affiliates">Affiliate program</QuietLink>
          {isAdmin ? <QuietLink href="/admin">Admin</QuietLink> : null}
        </div>

        <header className="min-w-0 space-y-1">
          <h1 className="font-display text-3xl break-words">
            {session.user.name || "Adventurer"}
          </h1>
          <p className="text-base text-muted-foreground break-words">{session.user.email}</p>
        </header>

        <AccountClient
          talePrimaryHref={talePrimaryHref}
          talePrimaryLabel={talePrimaryLabel}
          stats={adventurerStats}
          milestones={milestones}
          plan={
            plan
              ? {
                  id: plan.id,
                  name: plan.name,
                  priceUsd: plan.priceUsd,
                  annualPriceUsd: plan.annualPriceUsd,
                }
              : null
          }
          billingInterval={sub && isAnnualSubscriptionPlan(sub.plan) ? "year" : "month"}
          quota={{
            used: Number.isFinite(quota.limit) ? Math.min(quota.used, quota.limit) : quota.used,
            limit: Number.isFinite(quota.limit) ? quota.limit : null,
            credits: quota.credits,
            window: quota.window,
          }}
          renewsAt={sub?.periodEnd ? sub.periodEnd.toISOString() : null}
          cancelAtPeriodEnd={sub?.cancelAtPeriodEnd ?? false}
          email={session.user.email}
          emailVerified={userRow?.emailVerified ?? false}
          dobSet={!!userRow?.dateOfBirth}
          adult={adult}
          matureEnabled={userRow?.matureOptIn ?? false}
          legalStatus={legalStatus}
        />
        <SiteFooter />
      </div>
    </div>
  )
}
