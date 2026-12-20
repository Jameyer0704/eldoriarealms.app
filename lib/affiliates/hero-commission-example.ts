import { DEFAULT_COMMISSION_RATE_BPS } from "@/lib/affiliates/constants"
import { formatUsdFromCents } from "@/lib/affiliates/format"
import { worstCaseMonthlyAiUsd } from "@/lib/billing/cost"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import { getPlan } from "@/lib/billing/plans"

export interface AffiliateHeroCommissionExample {
  planId: "medium"
  planName: string
  paidUsd: number
  paidLabel: string
  processingCents: number
  processingLabel: string
  aiCostCents: number
  aiCostLabel: string
  netProfitCents: number
  netProfitLabel: string
  shareCents: number
  shareLabel: string
}

function usdLabel(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** Illustrative Hero-month affiliate example using the live server plan price. */
export function affiliateHeroCommissionExample(): AffiliateHeroCommissionExample {
  const hero = getPlan("medium")
  if (!hero) {
    throw new Error("Hero plan is missing from the catalog")
  }
  const priceCents = Math.round(hero.priceUsd * 100)
  const processingCents = estimateStripeFeeCents(priceCents)
  const aiCostCents = Math.round(
    worstCaseMonthlyAiUsd({
      aiTurnsPerMonth: hero.aiTurnsPerMonth,
      sceneImagesPerMonth: hero.limits.sceneImagesPerMonth,
      portraitsPerMonth: hero.limits.portraitsPerMonth,
    }) * 100,
  )
  const netProfitCents = priceCents - processingCents - aiCostCents
  const shareCents = Math.floor((Math.max(0, netProfitCents) * DEFAULT_COMMISSION_RATE_BPS) / 10000)
  return {
    planId: "medium",
    planName: hero.name,
    paidUsd: hero.priceUsd,
    paidLabel: usdLabel(hero.priceUsd),
    processingCents,
    processingLabel: formatUsdFromCents(processingCents),
    aiCostCents,
    aiCostLabel: formatUsdFromCents(aiCostCents),
    netProfitCents,
    netProfitLabel: formatUsdFromCents(netProfitCents),
    shareCents,
    shareLabel: formatUsdFromCents(shareCents),
  }
}
