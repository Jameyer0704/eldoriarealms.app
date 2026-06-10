import { getAuthSession } from "@/lib/auth"
import { getUserTier } from "@/lib/billing/quota"
import { PLANS, FREE_TIER_AI_TURNS } from "@/lib/billing/plans"
import { PricingClient } from "./pricing-client"

export const dynamic = "force-dynamic"
export const metadata = { title: "Pricing — Eldoria" }

export default async function PricingPage() {
  const session = await getAuthSession()
  const currentTier = session?.user ? await getUserTier(session.user.id) : "free"

  // Strip server-only price ids; the client subscribes by plan name.
  const plans = PLANS.map(({ id, name, priceUsd, aiTurnsPerMonth, blurb, perks }) => ({
    id,
    name,
    priceUsd,
    aiTurnsPerMonth,
    blurb,
    perks,
  }))

  return (
    <PricingClient
      plans={plans}
      currentTier={currentTier}
      isSignedIn={!!session?.user}
      freeTurns={FREE_TIER_AI_TURNS}
    />
  )
}
