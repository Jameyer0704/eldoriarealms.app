import { redirect } from "next/navigation"
import { ReferralPanel } from "@/components/admin/referral-panel"
import { requireOwnerSession } from "@/lib/affiliates/director-auth"
import { loadDirectorDashboard, refreshConversionSnapshots } from "@/lib/affiliates/director-queries"
import { siteOrigin } from "@/lib/affiliates/origin"

export const dynamic = "force-dynamic"
export const metadata = { title: "Referrals — Admin" }

export default async function AdminReferralsPage() {
  const gate = await requireOwnerSession()
  if (!gate.ok) redirect(gate.status === 401 ? "/login" : "/")

  await refreshConversionSnapshots()
  const origin = await siteOrigin()
  const dashboard = await loadDirectorDashboard(origin)

  return (
    <div className="min-h-dvh bg-background grain text-foreground overflow-x-hidden">
      <div className="relative z-10 max-w-3xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <ReferralPanel dashboard={dashboard} />
      </div>
    </div>
  )
}