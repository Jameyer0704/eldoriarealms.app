import { redirect } from "next/navigation"
import Link from "next/link"
import { getAuthSession } from "@/lib/auth"
import { getUserTier, checkAiQuota } from "@/lib/billing/quota"
import { getPlan } from "@/lib/billing/plans"
import { AccountClient } from "./account-client"

export const dynamic = "force-dynamic"
export const metadata = { title: "Account — Eldoria" }

export default async function AccountPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect("/login")

  const tier = await getUserTier(session.user.id)
  const quota = await checkAiQuota(session.user.id)
  const plan = tier === "free" ? null : getPlan(tier)

  return (
    <div className="min-h-dvh bg-background text-foreground px-4 py-8">
      <div className="max-w-lg mx-auto space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Account</h1>
          <p className="text-sm text-muted-foreground">{session.user.email}</p>
        </div>

        <div className="rounded-lg border border-primary/20 p-4 space-y-2">
          <h2 className="text-sm font-medium">Subscription</h2>
          <p className="text-sm">
            {plan ? (
              <>Current plan: <span className="text-primary font-medium">{plan.name}</span> (${plan.priceUsd}/mo)</>
            ) : (
              <>You&apos;re on the <span className="font-medium">free tier</span>.</>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            AI turns this month: {quota.used}
            {Number.isFinite(quota.limit) ? ` / ${quota.limit}` : " (unlimited)"}
          </p>
          <Link href="/pricing" className="text-sm text-primary hover:underline inline-block">
            {plan ? "Change plan" : "View plans"}
          </Link>
        </div>

        <AccountClient
          userName={session.user.name ?? ""}
          hasSubscription={plan !== null}
        />
      </div>
    </div>
  )
}
