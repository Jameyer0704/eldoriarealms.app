import { redirect } from "next/navigation"
import { authSwitchHref } from "@/lib/auth-return-path"
import Link from "next/link"
import { eq, sql } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameSessions, user } from "@/lib/db/schema"
import { buildAdventurerStats, ownedCampaignFromRow } from "@/lib/game/campaign-stats"
import { getUserTier, checkAiQuota, getActiveSubscription } from "@/lib/billing/quota"
import { getPlan } from "@/lib/billing/plans"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Shield } from "lucide-react"
import { isAtLeastAge, MATURE_MIN_AGE } from "@/lib/ai/content-mode"
import { getUserLegalAcceptanceStatus } from "@/lib/legal/acceptance"
import type { LegalAcceptanceStatus } from "@/lib/legal/acceptance-state"
import { SiteFooter } from "@/components/legal/site-footer"
import { loadAccountMilestones } from "@/app/actions/milestone-actions"
import { AccountClient } from "./account-client"

export const dynamic = "force-dynamic"
export const metadata = { title: "Account — Eldoria" }

export default async function AccountPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect(authSwitchHref("login", "/account"))

  const userId = session.user.id
  const [tier, quota, sub, [userRow], milestones] = await Promise.all([
    getUserTier(userId),
    checkAiQuota(userId),
    getActiveSubscription(userId),
    db
      .select({ role: user.role, dateOfBirth: user.dateOfBirth, emailVerified: user.emailVerified })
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
    <div className="min-h-dvh overflow-x-hidden bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-xl mx-auto min-w-0 px-4 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-6">
        {/* Header with back nav */}
        <div className="flex items-center justify-between reveal reveal-1">
          <Button asChild variant="outline" size="sm" className="btn-rune border-0">
            <Link href="/">
              <ArrowLeft className="size-3.5 mr-1.5" />
              Back to Lobby
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
              <Link href="/affiliates">Affiliate program</Link>
            </Button>
            {isAdmin && (
              <Button asChild variant="outline" size="sm" className="btn-rune border-0">
                <Link href="/admin">
                  <Shield className="size-3.5 mr-1.5" />
                  Admin Dashboard
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="text-center reveal reveal-2">
          <span className="eyebrow block mb-1">Your Account</span>
          <h1 className="font-display text-3xl font-bold text-gilt tracking-wide">
            {session.user.name || "Adventurer"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{session.user.email}</p>
        </div>

        <div className="divider-ornate w-32 mx-auto reveal reveal-2" />

        <AccountClient
          talePrimaryHref={talePrimaryHref}
          talePrimaryLabel={talePrimaryLabel}
          stats={adventurerStats}
          milestones={milestones}
          plan={plan ? { id: plan.id, name: plan.name, priceUsd: plan.priceUsd } : null}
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
          legalStatus={legalStatus}
        />
        <SiteFooter />
      </div>
    </div>
  )
}
