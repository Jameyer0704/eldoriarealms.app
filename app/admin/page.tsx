import { redirect } from "next/navigation"
import Link from "next/link"
import { getAuthSession } from "@/lib/auth"
import { isAdmin, getAdminStats, loadOperatorKpis } from "@/lib/admin"
import { OperatorOverview } from "@/components/admin/operator-overview"
import { loadFunnelStages } from "@/lib/growth/funnel-query"
import { FunnelCard } from "@/components/admin/funnel-card"
import { getPlan } from "@/lib/billing/plans"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Coins, Crown, Flame, Shield, Swords, Users } from "lucide-react"

export const dynamic = "force-dynamic"
export const metadata = { title: "Admin — Eldoria" }

function StatCard({
  icon,
  label,
  value,
  hint,
  delay,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint?: string
  delay: number
}) {
  return (
    <div className={`panel-ornate p-4 reveal reveal-${delay}`}>
      <div className="flex items-center gap-2 text-muted-foreground mb-2">
        {icon}
        <span className="eyebrow">{label}</span>
      </div>
      <p className="font-display text-2xl font-bold text-gilt">{value}</p>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  )
}

export default async function AdminPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect("/login")
  if (!(await isAdmin())) redirect("/")

  const [stats, funnelStages, kpis] = await Promise.all([
    getAdminStats(),
    loadFunnelStages(),
    loadOperatorKpis(),
  ])
  const subSummary =
    stats.activeSubscriptions.length > 0
      ? stats.activeSubscriptions
          .map((s) => `${s.count}× ${getPlan(s.plan)?.name ?? s.plan}`)
          .join(" · ")
      : "No active subscriptions yet"

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground overflow-x-hidden">
      <div className="relative z-10 max-w-5xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] space-y-8 min-w-0">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 reveal reveal-1 min-w-0">
          <Button asChild variant="outline" size="sm" className="btn-rune border-0">
            <Link href="/account">
              <ArrowLeft className="size-3.5 mr-1.5" />
              Account
            </Link>
          </Button>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
              <Link href="/admin/affiliates">Affiliates</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
              <Link href="/admin/margins">Margins</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
              <Link href="/admin/reports">Reports</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
              <a href="/api/health" target="_blank" rel="noreferrer">
                Health
              </a>
            </Button>
            <Shield className="size-4 text-primary" />
            <span className="eyebrow">Realm Administration</span>
          </div>
        </div>

        <div className="text-center reveal reveal-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-gilt tracking-wide">
            The Overseer&apos;s Ledger
          </h1>
          <div className="divider-ornate w-40 mx-auto mt-3" />
        </div>

        <OperatorOverview kpis={kpis} />

        {/* Revenue + usage stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Coins className="size-4" />}
            label="MRR"
            value={`$${stats.mrrUsd}`}
            hint={subSummary}
            delay={3}
          />
          <StatCard
            icon={<Crown className="size-4" />}
            label="Subscribers"
            value={String(stats.activeSubscriptions.reduce((a, s) => a + s.count, 0))}
            hint="active or trialing"
            delay={3}
          />
          <StatCard
            icon={<Flame className="size-4" />}
            label="AI Turns"
            value={stats.aiTurnsThisMonth.toLocaleString()}
            hint={`${stats.aiTurnsToday} today · this month`}
            delay={4}
          />
          <StatCard
            icon={<Swords className="size-4" />}
            label="Games"
            value={String(stats.totalSessions)}
            hint={`${stats.activeSessions} in play now`}
            delay={4}
          />
          <StatCard
            icon={<Users className="size-4" />}
            label="Accounts"
            value={String(stats.registeredUsers)}
            hint={`+${stats.newUsers7d} this week`}
            delay={5}
          />
          <StatCard
            icon={<Users className="size-4" />}
            label="Guests"
            value={String(stats.guestUsers)}
            hint="anonymous adventurers"
            delay={5}
          />
        </div>

        <FunnelCard stages={funnelStages} />

        {/* AI cost report (this month) */}
        <section className="panel-ornate p-5 reveal reveal-5">
          <h2 className="font-display text-sm tracking-wide mb-4 flex items-center gap-2">
            <Flame className="size-4 text-primary" />
            AI Usage &amp; Cost — This Month
          </h2>
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b border-primary/15">
                    <th className="pb-2 pr-4 font-normal eyebrow">Surface</th>
                    <th className="pb-2 pr-4 font-normal eyebrow">Calls</th>
                    <th className="pb-2 pr-4 font-normal eyebrow">Prompt tok</th>
                    <th className="pb-2 font-normal eyebrow">Output tok</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.aiUsageByKind.map((row) => (
                    <tr key={row.kind} className="border-b border-border/40 last:border-0">
                      <td className="py-2.5 pr-4">{row.kind}</td>
                      <td className="py-2.5 pr-4">{row.calls.toLocaleString()}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{row.promptTokens.toLocaleString()}</td>
                      <td className="py-2.5 text-muted-foreground">{row.completionTokens.toLocaleString()}</td>
                    </tr>
                  ))}
                  {stats.aiUsageByKind.length === 0 && (
                    <tr><td colSpan={4} className="py-4 text-muted-foreground italic">No AI calls this month.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b border-primary/15">
                    <th className="pb-2 pr-4 font-normal eyebrow">Model</th>
                    <th className="pb-2 pr-4 font-normal eyebrow">Calls</th>
                    <th className="pb-2 pr-4 font-normal eyebrow">Prompt tok</th>
                    <th className="pb-2 font-normal eyebrow">Output tok</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.aiUsageByModel.map((row) => (
                    <tr key={row.model} className="border-b border-border/40 last:border-0">
                      <td className="py-2.5 pr-4">{row.model}</td>
                      <td className="py-2.5 pr-4">{row.calls.toLocaleString()}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{row.promptTokens.toLocaleString()}</td>
                      <td className="py-2.5 text-muted-foreground">{row.completionTokens.toLocaleString()}</td>
                    </tr>
                  ))}
                  {stats.aiUsageByModel.length === 0 && (
                    <tr><td colSpan={4} className="py-4 text-muted-foreground italic">No AI calls this month.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Token counts start accumulating from the Phase-4 deploy; multiply by current xAI pricing to estimate spend per tier.
          </p>
        </section>

        {/* Recent users */}
        <section className="panel-ornate p-5 reveal reveal-5">
          <h2 className="font-display text-sm tracking-wide mb-4 flex items-center gap-2">
            <Users className="size-4 text-primary" />
            Newest Accounts
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-primary/15">
                  <th className="pb-2 pr-4 font-normal eyebrow">Name</th>
                  <th className="pb-2 pr-4 font-normal eyebrow">Email</th>
                  <th className="pb-2 pr-4 font-normal eyebrow">Joined</th>
                  <th className="pb-2 font-normal eyebrow">Role</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentUsers.map((u) => (
                  <tr key={u.id} className="border-b border-border/40 last:border-0">
                    <td className="py-2.5 pr-4">{u.name}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{u.email}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      {u.createdAt.toLocaleDateString()}
                    </td>
                    <td className="py-2.5">
                      {u.role === "admin" ? (
                        <span className="text-primary">admin</span>
                      ) : (
                        <span className="text-muted-foreground">user</span>
                      )}
                    </td>
                  </tr>
                ))}
                {stats.recentUsers.length === 0 && (
                  <tr><td colSpan={4} className="py-4 text-muted-foreground italic">No registered users yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent subscriptions */}
        <section className="panel-ornate p-5 reveal reveal-6">
          <h2 className="font-display text-sm tracking-wide mb-4 flex items-center gap-2">
            <Crown className="size-4 text-primary" />
            Subscriptions
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-primary/15">
                  <th className="pb-2 pr-4 font-normal eyebrow">Customer</th>
                  <th className="pb-2 pr-4 font-normal eyebrow">Plan</th>
                  <th className="pb-2 pr-4 font-normal eyebrow">Status</th>
                  <th className="pb-2 font-normal eyebrow">Period End</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentSubscriptions.map((s, i) => (
                  <tr key={i} className="border-b border-border/40 last:border-0">
                    <td className="py-2.5 pr-4 text-muted-foreground">{s.email ?? "—"}</td>
                    <td className="py-2.5 pr-4">{getPlan(s.plan)?.name ?? s.plan}</td>
                    <td className="py-2.5 pr-4">
                      <span className={s.status === "active" || s.status === "trialing" ? "text-accent" : "text-muted-foreground"}>
                        {s.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {s.periodEnd ? s.periodEnd.toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))}
                {stats.recentSubscriptions.length === 0 && (
                  <tr><td colSpan={4} className="py-4 text-muted-foreground italic">No subscriptions yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
