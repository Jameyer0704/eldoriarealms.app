import { getAuthSession } from "@/lib/auth"
import { getUserTier } from "@/lib/billing/quota"
import { PLANS, FREE_DAILY_AI_TURNS, TURN_PACK } from "@/lib/billing/plans"
import { stripePriceId, turnPackPriceId } from "@/lib/billing/stripe-prices"
import { PricingClient } from "./pricing-client"

export const dynamic = "force-dynamic"
export const metadata = { title: "Pricing — Eldoria" }

export default async function PricingPage() {
  const session = await getAuthSession()
  const currentTier = session?.user ? await getUserTier(session.user.id) : "free"

  // Strip server-only price ids; the client subscribes by plan name.
  // checkoutReady is false until that plan's Price id is configured, so the
  // button cannot open Checkout against a missing or wrong-mode price.
  const plans = PLANS.map(({ id, name, priceUsd, aiTurnsPerMonth, blurb, perks }) => ({
    id,
    name,
    priceUsd,
    aiTurnsPerMonth,
    blurb,
    perks,
    checkoutReady: stripePriceId(id).length > 0,
  }))

  return (
    <PricingClient
      plans={plans}
      currentTier={currentTier}
      isSignedIn={!!session?.user}
      freeTurns={FREE_DAILY_AI_TURNS}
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
