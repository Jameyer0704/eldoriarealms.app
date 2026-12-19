"use client"

import { useCallback, useEffect, useState } from "react"
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js"
import { loadStripe, type Stripe } from "@stripe/stripe-js"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2, Sparkles } from "lucide-react"
import { BillingIntervalToggle } from "@/components/billing/billing-interval-toggle"
import type { BillingInterval } from "@/lib/billing/plan-ids"
import type { TierId } from "@/lib/billing/plans"
import { cn } from "@/lib/utils"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { CheckoutDualConsent } from "@/components/billing/checkout-dual-consent"
import { checkoutConsentPayload } from "@/lib/billing/checkout-consent-payload"
import { UsPurchaseBlockedNotice } from "@/components/billing/us-purchase-blocked"
import { toast } from "sonner"

function formatUsdLabel(amount: number): string {
  return amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export interface UpgradePlanCard {
  id: TierId
  name: string
  priceUsd: number
  annualPriceUsd: number
  aiTurnsPerMonth: number
  blurb: string
  perks: string[]
  featured: boolean
  checkoutReadyMonth: boolean
  checkoutReadyYear: boolean
}

export interface UpgradePackCard {
  name: string
  turns: number
  priceUsd: number
  blurb: string
  checkoutReady: boolean
}

interface InGameUpgradeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  returnUrl: string
  plans: UpgradePlanCard[]
  pack: UpgradePackCard
  baselineTier: string
  baselineCredits: number
  onFulfillment: () => void
  exhaustedCopy?: string
  usPurchasesAllowed?: boolean
}

export function InGameUpgradeModal({
  open,
  onOpenChange,
  returnUrl,
  plans,
  pack,
  baselineTier,
  baselineCredits,
  onFulfillment,
  exhaustedCopy,
  usPurchasesAllowed = true,
}: InGameUpgradeModalProps) {
  const [interval, setInterval] = useState<BillingInterval>("month")
  const [stripe, setStripe] = useState<Stripe | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [polling, setPolling] = useState(false)
  const [packTermsChecked, setPackTermsChecked] = useState(false)
  const [packUsChecked, setPackUsChecked] = useState(false)
  const [planTermsChecked, setPlanTermsChecked] = useState(false)
  const [planUsChecked, setPlanUsChecked] = useState(false)

  const resetCheckout = useCallback(() => {
    setClientSecret(null)
    setBusy(null)
    setPolling(false)
    setPackTermsChecked(false)
    setPackUsChecked(false)
    setPlanTermsChecked(false)
    setPlanUsChecked(false)
  }, [])

  useEffect(() => {
    if (!open) resetCheckout()
  }, [open, resetCheckout])

  const pollStatus = useCallback(async () => {
    setPolling(true)
    const deadline = Date.now() + 120_000
    while (Date.now() < deadline) {
      const res = await fetch(
        `/api/billing/checkout-status?baselineCredits=${baselineCredits}&baselineTier=${encodeURIComponent(baselineTier)}`,
      )
      const data = (await res.json()) as { ready?: boolean }
      if (data.ready) {
        onFulfillment()
        onOpenChange(false)
        resetCheckout()
        return
      }
      await new Promise((r) => setTimeout(r, 2000))
    }
    setPolling(false)
  }, [baselineCredits, baselineTier, onFulfillment, onOpenChange, resetCheckout])

  const startCheckout = async (kind: "pack" | { tierId: TierId }) => {
    const subscription = kind !== "pack"
    if (subscription) {
      if (!planTermsChecked || !planUsChecked) {
        toast.error("Check both subscription agreement boxes before checkout.")
        return
      }
    } else if (!packTermsChecked || !packUsChecked) {
      toast.error("Check both purchase agreement boxes before checkout.")
      return
    }
    trackFunnel("upgrade_click")
    const key = kind === "pack" ? "pack" : `${kind.tierId}-${interval}`
    setBusy(key)
    try {
      const pageUrl = typeof window !== "undefined" ? window.location.href : returnUrl
      const body =
        kind === "pack"
          ? {
              kind: "pack" as const,
              returnUrl,
              ...checkoutConsentPayload(false, packTermsChecked, packUsChecked, pageUrl),
            }
          : {
              kind: "plan" as const,
              tierId: kind.tierId,
              interval,
              returnUrl,
              ...checkoutConsentPayload(true, planTermsChecked, planUsChecked, pageUrl),
            }
      const res = await fetch("/api/billing/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = (await res.json()) as {
        clientSecret?: string
        publishableKey?: string
        error?: string
      }
      if (!res.ok || !data.clientSecret || !data.publishableKey) {
        throw new Error(data.error ?? "Checkout unavailable")
      }
      const stripeJs = await loadStripe(data.publishableKey)
      setStripe(stripeJs)
      setClientSecret(data.clientSecret)
      void pollStatus()
    } catch {
      setBusy(null)
    }
  }

  const displayPrice = (plan: UpgradePlanCard) =>
    interval === "year" ? plan.annualPriceUsd : plan.priceUsd
  const displaySuffix = interval === "year" ? "/year" : "/month"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto border-primary/20 bg-card/95">
        <DialogHeader>
          <DialogTitle className="font-display text-gilt tracking-wide flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            Keep your story going
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {exhaustedCopy ??
              "The next chapter is waiting. Choose a gentle boost or a monthly courtship with the Muse — turns still refill every month, even on yearly plans."}
          </DialogDescription>
        </DialogHeader>

        {clientSecret && stripe ? (
          <div className="min-h-[420px] rounded-lg border border-border/60 overflow-hidden">
            <EmbeddedCheckoutProvider stripe={stripe} options={{ clientSecret }}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
            {polling && (
              <p className="text-xs text-center text-muted-foreground py-2 flex items-center justify-center gap-2">
                <Loader2 className="size-3 animate-spin" />
                Warming your allowance…
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {!usPurchasesAllowed ? <UsPurchaseBlockedNotice /> : null}
            <div className="flex justify-center">
              <BillingIntervalToggle value={interval} onChange={setInterval} />
            </div>

            <div className="panel-ornate p-4 space-y-2">
              {usPurchasesAllowed ? (
                <CheckoutDualConsent
                  subscription={false}
                  termsChecked={packTermsChecked}
                  usChecked={packUsChecked}
                  onTermsCheckedChange={setPackTermsChecked}
                  onUsCheckedChange={setPackUsChecked}
                />
              ) : null}
              <OfferRow
                title={pack.name}
                subtitle={pack.blurb}
                price={`$${pack.priceUsd}`}
                suffix="once"
                cta={`Add ${pack.turns} turns`}
                usPurchasesAllowed={usPurchasesAllowed}
                disabled={
                  !pack.checkoutReady || busy !== null || !packTermsChecked || !packUsChecked
                }
                loading={busy === "pack"}
                onClick={() => void startCheckout("pack")}
              />
            </div>

            {usPurchasesAllowed ? (
              <CheckoutDualConsent
                subscription
                termsChecked={planTermsChecked}
                usChecked={planUsChecked}
                onTermsCheckedChange={setPlanTermsChecked}
                onUsCheckedChange={setPlanUsChecked}
              />
            ) : null}

            <div className="grid gap-3">
              {plans.map((plan) => {
                const ready =
                  interval === "year" ? plan.checkoutReadyYear : plan.checkoutReadyMonth
                return (
                  <OfferRow
                    key={plan.id}
                    title={plan.name}
                    subtitle={plan.blurb}
                    price={`$${formatUsdLabel(displayPrice(plan))}`}
                    suffix={displaySuffix}
                    badge={plan.featured ? "Most popular" : undefined}
                    meta={`${plan.aiTurnsPerMonth.toLocaleString()} turns / month`}
                    cta="Choose plan"
                    usPurchasesAllowed={usPurchasesAllowed}
                    disabled={!ready || busy !== null || !planTermsChecked || !planUsChecked}
                    loading={busy === `${plan.id}-${interval}`}
                    onClick={() => void startCheckout({ tierId: plan.id })}
                    className={plan.featured ? "ring-1 ring-primary/40" : undefined}
                  />
                )
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function OfferRow({
  title,
  subtitle,
  price,
  suffix,
  cta,
  badge,
  meta,
  disabled,
  loading,
  onClick,
  className,
  usPurchasesAllowed,
}: {
  title: string
  subtitle: string
  price: string
  suffix: string
  cta: string
  badge?: string
  meta?: string
  disabled?: boolean
  loading?: boolean
  onClick: () => void
  className?: string
  usPurchasesAllowed: boolean
}) {
  if (!usPurchasesAllowed) {
    return <UsPurchaseBlockedNotice className="w-full" />
  }
  return (
    <div className={cn("rounded-xl border border-border/60 bg-background/40 p-4 space-y-2", className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-lg leading-tight">{title}</p>
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        </div>
        {badge ? <Badge variant="secondary">{badge}</Badge> : null}
      </div>
      <p>
        <span className="font-display text-2xl">{price}</span>
        <span className="text-sm text-muted-foreground"> {suffix}</span>
      </p>
      {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}
      <Button
        type="button"
        className="min-h-11 w-full"
        disabled={disabled || loading}
        onClick={onClick}
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : cta}
      </Button>
    </div>
  )
}