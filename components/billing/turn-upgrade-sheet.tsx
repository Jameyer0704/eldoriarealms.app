"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js"
import { loadStripe, type Stripe } from "@stripe/stripe-js"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2, Sparkles } from "lucide-react"
import { BillingIntervalToggle } from "@/components/billing/billing-interval-toggle"
import type { BillingInterval } from "@/lib/billing/plan-ids"
import type { TierId } from "@/lib/billing/plans"
import { cn } from "@/lib/utils"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { InviteFriendCard } from "@/components/growth/invite-friend-card"
import type { UpgradePackCard, UpgradePlanCard } from "@/components/game/in-game-upgrade-modal"
import { CheckoutDualConsent } from "@/components/billing/checkout-dual-consent"
import { checkoutConsentPayload } from "@/lib/billing/checkout-consent-payload"
import { UsPurchaseBlockedNotice } from "@/components/billing/us-purchase-blocked"
import { toast } from "sonner"

const SHEET_PLAN_IDS = ["basic", "medium", "advanced", "max"] as const

function formatUsdLabel(amount: number): string {
  return amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function TurnUpgradeSheet({
  open,
  onOpenChange,
  returnUrl,
  plans,
  pack,
  baselineTier,
  baselineCredits,
  remaining,
  window,
  onFulfillment,
  usPurchasesAllowed,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  returnUrl: string
  plans: UpgradePlanCard[]
  pack: UpgradePackCard
  baselineTier: string
  baselineCredits: number
  remaining: number | null
  window: "day" | "month"
  onFulfillment: () => void
  usPurchasesAllowed: boolean
}) {
  const [interval, setInterval] = useState<BillingInterval>("month")
  const [stripe, setStripe] = useState<Stripe | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [polling, setPolling] = useState(false)
  const [needsAccount, setNeedsAccount] = useState(false)
  const [packTermsChecked, setPackTermsChecked] = useState(false)
  const [packUsChecked, setPackUsChecked] = useState(false)
  const [planTermsChecked, setPlanTermsChecked] = useState(false)
  const [planUsChecked, setPlanUsChecked] = useState(false)

  const sheetPlans = SHEET_PLAN_IDS.map((id) => plans.find((plan) => plan.id === id)).filter(
    (plan): plan is UpgradePlanCard => plan != null,
  )

  const resetCheckout = useCallback(() => {
    setClientSecret(null)
    setBusy(null)
    setPolling(false)
    setNeedsAccount(false)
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
    setNeedsAccount(false)
    try {
      const body =
        kind === "pack"
          ? {
              kind: "pack" as const,
              returnUrl,
              ...checkoutConsentPayload(
                false,
                packTermsChecked,
                packUsChecked,
                typeof globalThis.window !== "undefined"
                  ? globalThis.window.location.href
                  : returnUrl,
              ),
            }
          : {
              kind: "plan" as const,
              tierId: kind.tierId,
              interval,
              returnUrl,
              ...checkoutConsentPayload(
                true,
                planTermsChecked,
                planUsChecked,
                typeof globalThis.window !== "undefined"
                  ? globalThis.window.location.href
                  : returnUrl,
              ),
            }
      const res = await fetch("/api/billing/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (res.status === 401) {
        setNeedsAccount(true)
        setBusy(null)
        return
      }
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

  const description =
    remaining === null
      ? "Your turns are open."
      : remaining === 0 && window === "day"
        ? "No turns left until midnight UTC."
        : remaining === 0 && window === "month"
          ? "No turns left until next month."
          : remaining !== null
            ? `You have ${remaining} turns left.`
            : ""

  const displayPrice = (plan: UpgradePlanCard) =>
    interval === "year" ? plan.annualPriceUsd : plan.priceUsd
  const displaySuffix = interval === "year" ? "/year" : "/month"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[90dvh] overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader>
          <SheetTitle className="font-display text-gilt tracking-wide flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            Keep playing
          </SheetTitle>
          <SheetDescription className="text-sm leading-relaxed">{description}</SheetDescription>
        </SheetHeader>

        {needsAccount ? (
          <p className="text-sm py-2">
            <Link href="/signup" className="text-primary underline underline-offset-2">
              Create an account to add turns
            </Link>
          </p>
        ) : null}

        {clientSecret && stripe ? (
          <div className="min-h-[420px] rounded-lg border border-border/60 overflow-hidden mt-4">
            <EmbeddedCheckoutProvider stripe={stripe} options={{ clientSecret }}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
            {polling ? (
              <p className="text-xs text-center text-muted-foreground py-2 flex items-center justify-center gap-2">
                <Loader2 className="size-3 animate-spin" />
                Warming your allowance…
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4 mt-4">
            {!usPurchasesAllowed ? <UsPurchaseBlockedNotice /> : null}
            <InviteFriendCard variant="account" />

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

            <div className="flex justify-center">
              <BillingIntervalToggle value={interval} onChange={setInterval} />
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
              {sheetPlans.map((plan) => {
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
                    disabled={
                      !ready || busy !== null || !planTermsChecked || !planUsChecked
                    }
                    loading={busy === `${plan.id}-${interval}`}
                    onClick={() => void startCheckout({ tierId: plan.id })}
                    className={plan.featured ? "ring-1 ring-primary/40" : undefined}
                  />
                )
              })}
            </div>

            <Link href="/pricing" className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">
              See every plan
            </Link>

            <Button
              type="button"
              variant="ghost"
              className="min-h-11 w-full"
              onClick={() => onOpenChange(false)}
            >
              Not now
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function OfferRow({
  title,
  subtitle,
  price,
  suffix,
  meta,
  badge,
  cta,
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
  meta?: string
  badge?: string
  cta: string
  disabled: boolean
  loading: boolean
  onClick: () => void
  className?: string
  usPurchasesAllowed: boolean
}) {
  return (
    <div className={cn("rounded-lg border border-border/70 bg-card/50 p-3 flex gap-3 min-w-0", className)}>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-2 min-w-0">
          <p className="font-display text-sm text-gilt truncate">{title}</p>
          {badge ? (
            <Badge className="text-[10px] bg-primary/15 text-primary border-primary/30 shrink-0">
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2">{subtitle}</p>
        {meta ? <p className="text-[11px] text-primary/90">{meta}</p> : null}
      </div>
      <div className="flex flex-col items-end justify-between shrink-0 gap-2">
        <p className="text-sm font-semibold tabular-nums">
          {price}
          <span className="text-muted-foreground font-normal text-xs"> {suffix}</span>
        </p>
        {usPurchasesAllowed ? (
          <Button
            size="sm"
            className="btn-ember border-0 min-h-11 h-11 text-xs"
            disabled={disabled}
            onClick={onClick}
          >
            {loading ? <Loader2 className="size-3.5 animate-spin" /> : cta}
          </Button>
        ) : (
          <UsPurchaseBlockedNotice className="max-w-[10.5rem] text-xs leading-snug px-2" />
        )}
      </div>
    </div>
  )
}