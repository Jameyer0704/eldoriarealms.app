"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { DEFAULT_COMMISSION_RATE_BPS, HOLDBACK_DAYS } from "@/lib/affiliates/constants"
import { formatUsdFromCents } from "@/lib/affiliates/format"
import {
  AFFILIATE_ESTIMATE_DEFAULT_SUBSCRIBERS,
  AFFILIATE_ESTIMATE_SLIDER_MAX,
  buildAffiliatePromoTemplates,
  estimateMonthlyAffiliateEarnings,
  type AffiliatePromoPlanRow,
} from "@/lib/affiliates/promo-kit"
import { FEATURED_PLAN_ID } from "@/lib/billing/plans"

export function PromoKitCard({
  referralUrl,
  plans,
}: {
  referralUrl: string
  plans: AffiliatePromoPlanRow[]
}) {
  const templates = useMemo(() => buildAffiliatePromoTemplates(referralUrl), [referralUrl])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [canShare, setCanShare] = useState(false)
  const [subscribers, setSubscribers] = useState(AFFILIATE_ESTIMATE_DEFAULT_SUBSCRIBERS)
  const [planId, setPlanId] = useState<string>(FEATURED_PLAN_ID)
  const timer = useRef<number | null>(null)
  const estimate = estimateMonthlyAffiliateEarnings(subscribers, planId, plans)
  const ratePercent = DEFAULT_COMMISSION_RATE_BPS / 100

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function")
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current)
    }
  }, [])

  async function copyTemplate(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return
    }
    setCopiedId(id)
    if (timer.current != null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopiedId(null), 2000)
  }

  async function shareFirst() {
    if (!canShare) return
    const text = templates[0]?.text ?? referralUrl
    try {
      await navigator.share({ text })
    } catch (error) {
      const name =
        error && typeof error === "object" && "name" in error ? String((error as { name: string }).name) : ""
      if (name === "AbortError") return
    }
  }

  return (
    <section className="panel-ornate p-4 space-y-4 min-w-0 max-w-full overflow-x-hidden">
      <h2 className="font-display text-lg text-gilt">Creator promo kit</h2>
      <div className="space-y-3 min-w-0">
        {templates.map((template) => (
          <div key={template.id} className="space-y-2 min-w-0">
            <p className="text-sm text-muted-foreground">{template.label}</p>
            <p className="text-base whitespace-pre-wrap break-words min-w-0">{template.text}</p>
            <button
              type="button"
              className="inline-flex w-full sm:w-auto min-h-[44px] max-w-full items-center justify-center rounded-md border border-primary/30 px-3 text-base"
              onClick={() => void copyTemplate(template.id, template.text)}
            >
              {copiedId === template.id ? "Copied" : `Copy ${template.label}`}
            </button>
          </div>
        ))}
      </div>
      {canShare ? (
        <button
          type="button"
          className="inline-flex w-full min-h-[44px] items-center justify-center rounded-md border border-primary/30 px-3 text-base"
          onClick={() => void shareFirst()}
        >
          Share
        </button>
      ) : null}
      <div className="space-y-3 min-w-0 border-t border-primary/15 pt-4">
        <label className="block space-y-1 min-w-0" htmlFor="affiliate-plan">
          <span className="text-base">Plan</span>
          <select
            id="affiliate-plan"
            className="w-full min-h-[44px] text-base rounded-md border border-primary/20 bg-background px-3"
            value={planId}
            onChange={(event) => setPlanId(event.target.value)}
          >
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} · ${plan.priceUsd}/mo
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 min-w-0" htmlFor="affiliate-subscribers">
          <span className="text-base">Paying subscribers</span>
          <span className="ml-2 text-base tabular-nums">{subscribers}</span>
          <input
            id="affiliate-subscribers"
            type="range"
            min={0}
            max={AFFILIATE_ESTIMATE_SLIDER_MAX}
            step={1}
            value={subscribers}
            aria-label="Paying subscribers"
            className="w-full min-h-[44px] text-base"
            onChange={(event) => setSubscribers(Number.parseInt(event.target.value, 10) || 0)}
          />
        </label>
        <p className="text-base break-words">
          Illustrative estimate: {formatUsdFromCents(estimate.commissionCents)} per month
        </p>
        <p className="text-sm text-muted-foreground break-words">
          {ratePercent}% of net profit after card fees and AI costs, if {subscribers} paying{" "}
          {estimate.planName || "plan"} subscribers use their full monthly allowance. Not a guarantee.
          Statements use that month&apos;s payments, refunds, and AI cost, then a {HOLDBACK_DAYS}-day hold.
        </p>
      </div>
    </section>
  )
}