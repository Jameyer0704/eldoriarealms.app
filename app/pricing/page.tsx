import { headers } from "next/headers"
import { getAuthSession } from "@/lib/auth"
import { usPurchasesAllowedFromHeaders } from "@/lib/billing/us-purchase"
import { getUserTier } from "@/lib/billing/quota"
import {
  FEATURED_PLAN_ID,
  FREE_DAILY_AI_TURNS,
  getEffectiveTurnPack,
  listEffectivePlans,
} from "@/lib/billing/plans"
import { keepsakePackById } from "@/lib/billing/cosmetics"
import { listConfiguredKeepsakePacks } from "@/lib/billing/stripe-price-catalog"
import { keepsakeCheckoutPriceId, stripePriceId, turnPackPriceId } from "@/lib/billing/stripe-prices"
import { PricingClient } from "./pricing-client"
import { publicPageMetadata } from "@/lib/seo/public-routes"
import { faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"
import { pricingComparison, pricingFaqs } from "@/lib/pricing/faq"

export const dynamic = "force-dynamic"
export const metadata = publicPageMetadata({
  title: "Pricing — Eldoria",
  path: "/pricing",
  description:
    "Compare free and paid plans for Eldoria Realms, a free AI fantasy RPG in your browser. Start free, then add turns for longer campaigns.",
  image: true,
})

export default async function PricingPage() {
  const headerList = await headers()
  const usPurchasesAllowed = usPurchasesAllowedFromHeaders(headerList)
  const session = await getAuthSession()
  const currentTier = session?.user ? await getUserTier(session.user.id) : "free"

  const turnPack = getEffectiveTurnPack()
  const keepsakes = listConfiguredKeepsakePacks()
    .map((id) => {
      const pack = keepsakePackById(id)
      if (!pack) return null
      return {
        id,
        name: pack.name,
        priceUsd: pack.priceUsd,
        blurb: pack.blurb,
        checkoutReady: keepsakeCheckoutPriceId(id).length > 0,
      }
    })
    .filter((p): p is NonNullable<typeof p> => p != null)

  const plans = listEffectivePlans().map(({ id, name, priceUsd, annualPriceUsd, aiTurnsPerMonth, blurb, perks, featured, limits }) => ({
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

  const faqs = pricingFaqs()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(faqPageJsonLd(faqs.map((item) => ({ question: item.question, answer: item.answer })))),
        }}
      />
      <PricingClient
        plans={plans}
        currentTier={currentTier}
        isSignedIn={!!session?.user}
        freeTurns={FREE_DAILY_AI_TURNS}
        featuredPlanId={FEATURED_PLAN_ID}
        faqs={faqs}
        comparison={pricingComparison()}
        pack={{
          name: turnPack.name,
          turns: turnPack.turns,
          priceUsd: turnPack.priceUsd,
          blurb: turnPack.blurb,
          checkoutReady: turnPackPriceId().length > 0,
        }}
        keepsakes={keepsakes}
        usPurchasesAllowed={usPurchasesAllowed}
      />
    </>
  )
}