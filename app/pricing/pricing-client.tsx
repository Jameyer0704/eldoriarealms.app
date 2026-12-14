"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { authClient } from "@/lib/auth-client"
import { checkoutPlanId, type BillingInterval } from "@/lib/billing/plan-ids"
import { toast } from "sonner"
import { ArrowLeft, Check, Loader2 } from "lucide-react"
import { BillingIntervalToggle } from "@/components/billing/billing-interval-toggle"
import { SiteFooter } from "@/components/legal/site-footer"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { PricingCompare } from "@/components/marketing/pricing-compare"
import { PricingFaq } from "@/components/marketing/pricing-faq"
import { pricingComparison, type PricingFaqItem } from "@/lib/pricing/faq"
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"
import { signupRedirect } from "@/lib/auth-return-path"

interface PlanView {
  id: string
  name: string
  priceUsd: number
  annualPriceUsd: number
  aiTurnsPerMonth: number
  blurb: string
  perks: string[]
  featured: boolean
  checkoutReadyMonth: boolean
  checkoutReadyYear: boolean
  limits: {
    sceneImagesPerMonth: number
    portraitsPerMonth: number
    savedAdventures: number
    characterSlots: number
    storyMemoryChars: number
    turnRolloverPercent: number
    priorityDm: boolean
    premiumNarratorVoices: boolean
  }
}

interface PackView {
  name: string
  turns: number
  priceUsd: number
  blurb: string
  checkoutReady: boolean
}

interface KeepsakeView {
  id: string
  name: string
  priceUsd: number
  blurb: string
  checkoutReady: boolean
}

interface PricingClientProps {
  plans: PlanView[]
  currentTier: string
  isSignedIn: boolean
  freeTurns: number
  pack: PackView
  keepsakes: KeepsakeView[]
  featuredPlanId: string
  faqs: PricingFaqItem[]
}

export function PricingClient({
  plans,
  currentTier,
  isSignedIn,
  freeTurns,
  pack,
  keepsakes,
  featuredPlanId,
  faqs,
}: PricingClientProps) {
  const router = useRouter()
  const [interval, setInterval] = useState<BillingInterval>("month")
  const [busyPlan, setBusyPlan] = useState<string | null>(null)

  const handleSubscribe = async (planId: string) => {
    trackFunnel("upgrade_click")
    if (!isSignedIn) {
      router.push(signupRedirect("/pricing"))
      return
    }
    const checkoutPlan = checkoutPlanId(planId as "basic", interval)
    setBusyPlan(checkoutPlan)
    try {
      const origin = window.location.origin
      const { error } = await authClient.subscription.upgrade({
        plan: checkoutPlan,
        successUrl: `${origin}/account?upgraded=1`,
        cancelUrl: `${origin}/pricing`,
      })
      if (error) toast.error(error.message ?? "Could not start checkout")
    } finally {
      setBusyPlan(null)
    }
  }

  const handleKeepsake = async (packId: string) => {
    trackFunnel("upgrade_click")
    if (!isSignedIn) {
      router.push(signupRedirect("/pricing"))
      return
    }
    setBusyPlan(`keepsake:${packId}`)
    try {
      const res = await fetch("/api/billing/keepsake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Could not start checkout")
        return
      }
      window.location.href = data.url
    } catch {
      toast.error("Could not start checkout")
    } finally {
      setBusyPlan(null)
    }
  }

  const handlePack = async () => {
    trackFunnel("upgrade_click")
    if (!isSignedIn) {
      router.push(signupRedirect("/pricing"))
      return
    }
    setBusyPlan("pack")
    try {
      const res = await fetch("/api/billing/pack", { method: "POST" })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Could not start checkout")
        return
      }
      window.location.href = data.url
    } catch {
      toast.error("Could not start checkout")
    } finally {
      setBusyPlan(null)
    }
  }

  const displayPrice = (plan: PlanView) => (interval === "year" ? plan.annualPriceUsd : plan.priceUsd)
  const ready = (plan: PlanView) => (interval === "year" ? plan.checkoutReadyYear : plan.checkoutReadyMonth)

  const featuredPlan = plans.find((plan) => plan.id === featuredPlanId) ?? plans[0]
  const otherPlans = plans.filter((plan) => plan.id !== featuredPlan?.id)

  const planSubscribeLabel = (plan: PlanView) => {
    const isCurrent = plan.id === currentTier
    if (isCurrent) return "Your Plan"
    if (!ready(plan)) return "Unavailable"
    if (busyPlan === checkoutPlanId(plan.id as "basic", interval)) return "Opening checkout..."
    return isSignedIn ? "Subscribe" : "Sign Up to Subscribe"
  }

  const renderPlanCard = (plan: PlanView, opts: { featured?: boolean; index?: number }) => {
    const isCurrent = plan.id === currentTier
    const isFeatured = Boolean(opts.featured)
    const checkoutBusy = busyPlan === checkoutPlanId(plan.id as "basic", interval)
    const disabled = isCurrent || !ready(plan) || busyPlan !== null
    const subscribeButton = isFeatured ? (
      <PrimaryAction
        disabled={disabled}
        onClick={() => {
          if (!isSignedIn) {
            router.push(signupRedirect("/pricing"))
            return
          }
          void handleSubscribe(plan.id)
        }}
      >
        {checkoutBusy ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" />
            Opening checkout...
          </span>
        ) : (
          planSubscribeLabel(plan)
        )}
      </PrimaryAction>
    ) : (
      <Button
        className="w-full min-h-11 text-base font-display tracking-wide border-0 btn-rune"
        variant="outline"
        disabled={disabled}
        onClick={() => void handleSubscribe(plan.id)}
      >
        {checkoutBusy ? (
          <>
            <Loader2 className="size-4 mr-2 animate-spin" />
            Opening checkout...
          </>
        ) : (
          planSubscribeLabel(plan)
        )}
      </Button>
    )

    return (
      <div
        key={plan.id}
        id={`plan-${plan.id}`}
        className={`panel-ornate panel-ornate--hover flex flex-col p-6 ${
          opts.index != null ? `reveal reveal-${Math.min(opts.index + 3, 6)}` : ""
        } ${isFeatured ? "shadow-[0_0_50px_-12px_oklch(0.78_0.13_80/0.35)]" : ""}`}
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className={`font-display text-lg tracking-wide ${isFeatured ? "text-gilt" : ""}`}>{plan.name}</h2>
          {isCurrent ? (
            <Badge className="bg-primary/15 text-primary border border-primary/40">Current</Badge>
          ) : isFeatured ? (
            <Badge className="bg-primary text-primary-foreground">Most popular</Badge>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground italic mb-4">{plan.blurb}</p>
        <p className="mb-1">
          <span className="font-display text-4xl font-bold">${displayPrice(plan)}</span>
          <span className="text-sm text-muted-foreground">{interval === "year" ? " /year" : " /month"}</span>
        </p>
        {interval === "year" && (
          <p className="text-[11px] text-amber-200/90 mb-2">
            ~${(displayPrice(plan) / 12).toFixed(0)}/mo · 2 months free vs monthly
          </p>
        )}
        <p className="text-xs text-primary mb-5">{plan.aiTurnsPerMonth.toLocaleString()} AI turns / month</p>
        <ul className="space-y-2 mb-6 flex-1">
          {plan.perks.map((perk) => (
            <li key={perk} className="flex items-start gap-2 text-sm text-foreground/85">
              <Check className="size-3.5 text-primary shrink-0 mt-1" />
              {perk}
            </li>
          ))}
        </ul>
        {subscribeButton}
      </div>
    )
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-arcane grain text-foreground">
      <div className="relative z-10 mx-auto min-w-0 max-w-6xl space-y-10 px-4 py-8">
        <div className="flex items-center justify-between reveal reveal-1">
          <Button asChild variant="outline" size="sm" className="btn-rune border-0">
            <Link href="/">
              <ArrowLeft className="size-3.5 mr-1.5" />
              Back to Lobby
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="btn-rune border-0">
            <Link href="/account">Manage Subscription</Link>
          </Button>
        </div>

        <div className="text-center space-y-4">
          <span className="eyebrow block reveal reveal-1">Eldoria · Living Realms</span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-gilt tracking-wide reveal reveal-2">
            Court the Muse on your terms
          </h1>
          <div className="divider-ornate w-40 mx-auto reveal reveal-2" />
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto italic reveal reveal-3">
            Play free with {freeTurns} gentle turns each day. Paid plans refill every calendar month — yearly billing
            saves about two months and does not dump a year of turns at once.
          </p>
          <div className="flex justify-center reveal reveal-3">
            <BillingIntervalToggle value={interval} onChange={setInterval} />
          </div>
          <p className="text-xs text-muted-foreground/80 max-w-lg mx-auto">
            Plans are for turns, art, voice, and library space.
          </p>
        </div>

        <div
          id="torchlight"
          className="panel-ornate p-6 flex flex-col sm:flex-row sm:items-center gap-4 reveal reveal-3"
        >
          <div className="flex-1">
            <h2 className="font-display text-lg tracking-wide text-gilt">{pack.name}</h2>
            <p className="text-sm text-muted-foreground mt-1">{pack.blurb}</p>
          </div>
          <div className="flex items-center gap-4">
            <p>
              <span className="font-display text-3xl font-bold">${pack.priceUsd}</span>
              <span className="text-sm text-muted-foreground"> once</span>
            </p>
            <Button
              className="btn-ember border-0 font-display tracking-wide h-11"
              disabled={!pack.checkoutReady || busyPlan !== null}
              onClick={handlePack}
            >
              {busyPlan === "pack" ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Opening checkout...
                </>
              ) : !pack.checkoutReady ? (
                "Unavailable"
              ) : isSignedIn ? (
                `Add ${pack.turns} turns`
              ) : (
                "Sign up to buy"
              )}
            </Button>
          </div>
        </div>

        {keepsakes.length > 0 ? (
          <section id="keepsakes" className="space-y-4 reveal reveal-4">
            <div className="text-center space-y-2">
              <h2 className="font-display text-xl tracking-wide text-gilt">Keepsake packs</h2>
              <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                Cosmetic-only accents for portraits, journals, and hero cards. No extra story turns.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {keepsakes.map((item) => {
                const busy = busyPlan === `keepsake:${item.id}`
                return (
                  <div key={item.id} className="panel-ornate p-5 flex flex-col gap-3 h-full">
                    <div>
                      <h3 className="font-display text-base tracking-wide">{item.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{item.blurb}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-3">
                      <p>
                        <span className="font-display text-2xl font-bold">${item.priceUsd}</span>
                        <span className="text-sm text-muted-foreground"> once</span>
                      </p>
                      <Button
                        variant="outline"
                        className="btn-rune border-0 font-display tracking-wide h-11 min-w-[7.5rem]"
                        disabled={!item.checkoutReady || busyPlan !== null}
                        onClick={() => handleKeepsake(item.id)}
                      >
                        {busy ? (
                          <>
                            <Loader2 className="size-4 mr-2 animate-spin" />
                            Opening...
                          </>
                        ) : isSignedIn ? (
                          "Buy"
                        ) : (
                          "Sign up"
                        )}
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        ) : null}

        {featuredPlan ? (
          <div className="max-w-md mx-auto">{renderPlanCard(featuredPlan, { featured: true, index: 0 })}</div>
        ) : null}

        {otherPlans.length > 0 ? (
          <details className="min-w-0">
            <summary className="flex min-h-11 cursor-pointer list-none items-center text-base text-muted-foreground [&::-webkit-details-marker]:hidden">
              Other plans
            </summary>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
              {otherPlans.map((plan, i) => renderPlanCard(plan, { index: i + 1 }))}
            </div>
          </details>
        ) : null}

        <PricingCompare model={pricingComparison()} interval={interval} />

        <PricingFaq items={faqs} />

        <QuietLink href="/faq">Help and players guide</QuietLink>

        <div className="text-center text-xs text-muted-foreground/70 space-y-2">
          <p>Secure payments by Stripe. Cancel anytime; you keep access through the period you paid for.</p>
        </div>
        <SiteFooter />
      </div>
    </div>
  )
}