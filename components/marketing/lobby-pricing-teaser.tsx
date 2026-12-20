"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  FEATURED_PLAN_ID,
  FREE_DAILY_AI_TURNS,
  isValidLobbyPlanTeaserPrice,
} from "@/lib/billing/plans"
import type { LobbyPlanTeaserRow } from "@/lib/billing/plans"
import { trackFunnel } from "@/lib/growth/funnel-client"

export type LobbyPricingTeaserProps = {
  plans: LobbyPlanTeaserRow[]
}

export function LobbyPricingTeaser({ plans }: LobbyPricingTeaserProps) {
  const pricedPlans = plans.filter((p) => isValidLobbyPlanTeaserPrice(p.priceUsd))
  const featured =
    pricedPlans.find((p) => p.id === FEATURED_PLAN_ID) ??
    pricedPlans.find((p) => p.featured) ??
    pricedPlans[1]
  return (
    <section className="panel-ornate p-6 sm:p-8 space-y-4 text-center max-w-3xl mx-auto">
      <span className="eyebrow text-xs tracking-widest text-muted-foreground">Plans & packs</span>
      <h2 className="font-display text-2xl sm:text-3xl text-gilt tracking-wide">
        Romance at your own pace
      </h2>
      <p className="text-sm text-muted-foreground italic max-w-lg mx-auto">
        Start with {FREE_DAILY_AI_TURNS} free turns a day. Upgrade for monthly story fuel, illustrated scenes, and a
        library that grows with you — yearly plans save about two months and still refill turns every month.
      </p>
      <div className="flex flex-wrap justify-center gap-3 text-xs text-foreground/80">
        {pricedPlans.map((p) => (
          <span key={p.id} className="rounded-full border border-primary/20 px-3 py-1">
            {p.name} · from ${p.priceUsd}/mo
          </span>
        ))}
      </div>
      <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
        <Button asChild className="btn-ember border-0 font-display min-h-11">
          <Link href={`/pricing#plan-${featured?.id ?? "medium"}`} onClick={() => trackFunnel("upgrade_click")}>
            See {featured?.name ?? "Hero"}
          </Link>
        </Button>
        <Button asChild variant="outline" className="btn-rune border-0 min-h-11">
          <Link href="/pricing" onClick={() => trackFunnel("upgrade_click")}>
            Compare all plans
          </Link>
        </Button>
      </div>
    </section>
  )
}