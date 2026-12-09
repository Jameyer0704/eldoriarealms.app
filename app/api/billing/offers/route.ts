import { NextResponse } from "next/server"
import { FEATURED_PLAN_ID, PLANS, TURN_PACK } from "@/lib/billing/plans"
import { stripePriceId, turnPackPriceId } from "@/lib/billing/stripe-prices"

export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json({
    featuredPlanId: FEATURED_PLAN_ID,
    pack: {
      name: TURN_PACK.name,
      turns: TURN_PACK.turns,
      priceUsd: TURN_PACK.priceUsd,
      blurb: TURN_PACK.blurb,
      checkoutReady: turnPackPriceId().length > 0,
    },
    plans: PLANS.map((p) => ({
      id: p.id,
      name: p.name,
      priceUsd: p.priceUsd,
      annualPriceUsd: p.annualPriceUsd,
      aiTurnsPerMonth: p.aiTurnsPerMonth,
      blurb: p.blurb,
      perks: p.perks,
      featured: p.featured,
      limits: p.limits,
      checkoutReadyMonth: stripePriceId(p.id, "month").length > 0,
      checkoutReadyYear: stripePriceId(p.id, "year").length > 0,
    })),
  })
}