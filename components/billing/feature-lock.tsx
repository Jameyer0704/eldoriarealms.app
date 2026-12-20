"use client"

import { useEffect, useState } from "react"
import {
  cheapestUnlockingPlanFromRows,
  type FeatureLockPlan,
} from "@/lib/billing/feature-lock-price"
import type { TierFeature } from "@/lib/billing/plans"

function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function FeatureLock({
  feature,
  lead,
}: {
  feature: TierFeature
  lead?: string
}) {
  const [plan, setPlan] = useState<FeatureLockPlan | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetch("/api/billing/offers")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { plans?: FeatureLockPlan[] } | null) => {
        if (cancelled || !data?.plans) return
        setPlan(cheapestUnlockingPlanFromRows(data.plans, feature))
      })
      .catch(() => {
        /* keep the plans link even if offers are unavailable */
      })
    return () => {
      cancelled = true
    }
  }, [feature])

  return (
    <span>
      {lead ? `${lead} ` : null}
      {plan ? (
        <>
          Included with {plan.name} from ${formatUsd(plan.priceUsd)}/mo.{" "}
        </>
      ) : null}
      <a href="/pricing" className="text-primary hover:underline">
        See plans
      </a>
    </span>
  )
}
