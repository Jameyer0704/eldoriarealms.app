import { redirect } from "next/navigation"
import { authSwitchHref } from "@/lib/auth-return-path"
import { PageFrame } from "@/components/ui/page-frame"
import { headers } from "next/headers"
import { getAuthSession } from "@/lib/auth"
import { getAffiliateByUserId, loadAffiliateDashboard } from "@/lib/affiliates/queries"
import { upsertKnownDeviceForAffiliate } from "@/lib/affiliates/attribution"
import { siteOrigin } from "@/lib/affiliates/origin"
import { clientIp } from "@/lib/security/rate-limit"
import { AffiliatePortal } from "@/components/affiliates/portal"
import { SiteFooter } from "@/components/legal/site-footer"
import { listEffectivePlans } from "@/lib/billing/plans"

export const dynamic = "force-dynamic"
export const metadata = { title: "Affiliate program — Eldoria" }

export default async function AffiliatesPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect(authSwitchHref("login", "/affiliates"))

  const affiliate = await getAffiliateByUserId(session.user.id)
  const origin = await siteOrigin()
  const promoPlans = listEffectivePlans().map(({ id, name, priceUsd, aiTurnsPerMonth, limits }) => ({
    id,
    name,
    priceUsd,
    aiTurnsPerMonth,
    limits,
  }))

  if (!affiliate) {
    return (
      <AffiliateShell>
        <AffiliatePortal view={{ kind: "apply" }} />
      </AffiliateShell>
    )
  }

  if (affiliate.status === "pending") {
    return (
      <AffiliateShell>
        <AffiliatePortal view={{ kind: "status", status: "pending" }} />
      </AffiliateShell>
    )
  }

  if (affiliate.status === "paused" || affiliate.status === "banned") {
    return (
      <AffiliateShell>
        <AffiliatePortal view={{ kind: "status", status: affiliate.status }} />
      </AffiliateShell>
    )
  }

  if (affiliate.status === "active") {
    const h = await headers()
    const req = new Request(origin, { headers: h })
    const ip = clientIp(req)
    const ua = h.get("user-agent") ?? ""
    await upsertKnownDeviceForAffiliate({ affiliateId: affiliate.id, ip, userAgent: ua })

    const dash = await loadAffiliateDashboard(affiliate.id, origin)
    if (!dash) redirect("/")

    return (
      <AffiliateShell>
        <AffiliatePortal view={{ kind: "dashboard", dash }} plans={promoPlans} />
      </AffiliateShell>
    )
  }

  return (
    <AffiliateShell>
      <AffiliatePortal view={{ kind: "apply" }} />
    </AffiliateShell>
  )
}

function AffiliateShell({ children }: { children: React.ReactNode }) {
  return (
    <PageFrame>
      <div className="mx-auto min-w-0 max-w-3xl space-y-8 overflow-x-hidden">
        {children}
        <SiteFooter />
      </div>
    </PageFrame>
  )
}