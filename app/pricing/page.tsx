import { getAuthSession } from "@/lib/auth"
import { getUserTier } from "@/lib/billing/quota"
import { FEATURED_PLAN_ID, PLANS, FREE_DAILY_AI_TURNS, TURN_PACK } from "@/lib/billing/plans"
import { stripePriceId, turnPackPriceId } from "@/lib/billing/stripe-prices"
import { PricingClient } from "./pricing-client"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const dynamic = "force-dynamic"
export const metadata = publicPageMetadata({ title: "Pricing — Eldoria", path: "/pricing" })

export default async function PricingPage() {
  const session = await getAuthSession()
  const currentTier = session?.user ? await getUserTier(session.user.id) : "free"

  const plans = PLANS.map(({ id, name, priceUsd, annualPriceUsd, aiTurnsPerMonth, blurb, perks, featured, limits }) => ({
    id,
    name,
    priceUsd,
    annualPriceUsd,
    aiTurnsPerMonth,
    blurb,
    perks,
    featured,
    limits,
    checkoutReadyMonth: stripePriceId(id, "month").length > 0,
    checkoutReadyYear: stripePriceId(id, "year").length > 0,
  }))

  return (
    <PricingClient
      plans={plans}
      currentTier={currentTier}
      isSignedIn={!!session?.user}
      freeTurns={FREE_DAILY_AI_TURNS}
      featuredPlanId={FEATURED_PLAN_ID}
      pack={{
        name: TURN_PACK.name,
        turns: TURN_PACK.turns,
        priceUsd: TURN_PACK.priceUsd,
        blurb: TURN_PACK.blurb,
        checkoutReady: turnPackPriceId().length > 0,
      }}
    />
  )
}