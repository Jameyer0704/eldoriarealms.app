"use client"

import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckoutDualConsent } from "@/components/billing/checkout-dual-consent"
import { checkoutConsentPayload } from "@/lib/billing/checkout-consent-payload"
import { UsPurchaseBlockedNotice } from "@/components/billing/us-purchase-blocked"
import { checkoutPlanId, type BillingInterval } from "@/lib/billing/plan-ids"
import { toast } from "sonner"
import { Check, ChevronDown, Loader2 } from "lucide-react"
import { BillingIntervalToggle } from "@/components/billing/billing-interval-toggle"
import { SiteFooter } from "@/components/legal/site-footer"
import { trackFunnel } from "@/lib/growth/funnel-client"
import { PricingCompare } from "@/components/marketing/pricing-compare"
import { PricingFaq } from "@/components/marketing/pricing-faq"
import type { PricingComparison, PricingFaqItem } from "@/lib/pricing/faq"
import { PrimaryAction } from "@/components/ui/primary-action"
import { QuietLink } from "@/components/ui/quiet-link"
import { PageFrame } from "@/components/ui/page-frame"
import { signupRedirect } from "@/lib/auth-return-path"
import {
  PRICING_MORE_TIER_IDS,
  PRICING_PRIMARY_TIER_IDS,
  annualSavingsUsd,
} from "@/lib/pricing/plan-layout"
function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const SUB_CONSENT_STATUS_ID = "pricing-sub-consent-status"
const SUB_CONSENT_STATUS = "Check both agreement boxes to enable the subscription buttons."
const readableDisabledClass =
  "disabled:opacity-100 disabled:!opacity-100 disabled:border disabled:border-[var(--el-border-strong)] disabled:bg-secondary disabled:text-foreground"
const readableFeaturedDisabledClass =
  "disabled:opacity-100 disabled:!opacity-100 disabled:!bg-secondary disabled:!text-foreground disabled:border disabled:border-[var(--el-border-strong)]"

function PricingDisclosure({
  id,
  title,
  children,
}: {
  id?: string
  title: string
  children: ReactNode
}) {
  return (
    <details
      id={id}
      className="group min-w-0 rounded-2xl border border-[var(--el-border-strong)] bg-card"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-base text-foreground [&::-webkit-details-marker]:hidden">
        <span className="font-display">{title}</span>
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 text-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="space-y-3 border-t border-[var(--el-border-strong)] px-4 pb-4 pt-3">{children}</div>
    </details>
  )
}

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
  /** Built on the server so env-based plan prices match during hydration. */
  comparison: PricingComparison
  usPurchasesAllowed: boolean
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
  comparison,
  usPurchasesAllowed,
}: PricingClientProps) {
  const router = useRouter()
  const [interval, setInterval] = useState<BillingInterval>("month")
  const [busyPlan, setBusyPlan] = useState<string | null>(null)
  const [subTermsChecked, setSubTermsChecked] = useState(false)
  const [subUsChecked, setSubUsChecked] = useState(false)
  const [onceTermsChecked, setOnceTermsChecked] = useState(false)
  const [onceUsChecked, setOnceUsChecked] = useState(false)

  const ensureSubConsent = () => {
    if (subTermsChecked && subUsChecked) return true
    toast.error("Check both subscription agreement boxes before checkout.")
    return false
  }

  const ensureOnceConsent = () => {
    if (onceTermsChecked && onceUsChecked) return true
    toast.error("Check both purchase agreement boxes before checkout.")
    return false
  }

  const consentPageUrl = () =>
    typeof window !== "undefined" ? window.location.href : "/pricing"

  const handleSubscribe = async (planId: string) => {
    trackFunnel("upgrade_click")
    if (!isSignedIn) {
      router.push(signupRedirect("/pricing"))
      return
    }
    if (!ensureSubConsent()) return
    const checkoutPlan = checkoutPlanId(planId as "basic", interval)
    setBusyPlan(checkoutPlan)
    try {
      const origin = window.location.origin
      const res = await fetch("/api/billing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: checkoutPlan,
          annual: interval === "year",
          successUrl: `${origin}/account?upgraded=1`,
          cancelUrl: `${origin}/pricing`,
          ...checkoutConsentPayload(true, subTermsChecked, subUsChecked, consentPageUrl()),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Could not start checkout")
        return
      }
      window.location.href = data.url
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
    if (!ensureOnceConsent()) return
    setBusyPlan(`keepsake:${packId}`)
    try {
      const res = await fetch("/api/billing/keepsake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packId,
          ...checkoutConsentPayload(false, onceTermsChecked, onceUsChecked, consentPageUrl()),
        }),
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
    if (!ensureOnceConsent()) return
    setBusyPlan("pack")
    try {
      const res = await fetch("/api/billing/pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          checkoutConsentPayload(false, onceTermsChecked, onceUsChecked, consentPageUrl()),
        ),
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

  const displayPrice = (plan: PlanView) => (interval === "year" ? plan.annualPriceUsd : plan.priceUsd)
  const ready = (plan: PlanView) => (interval === "year" ? plan.checkoutReadyYear : plan.checkoutReadyMonth)

  const planById = new Map(plans.map((p) => [p.id, p]))
  const primaryPlans = PRICING_PRIMARY_TIER_IDS.map((id) => planById.get(id)).filter(
    (p): p is PlanView => p != null,
  )
  const morePlans = PRICING_MORE_TIER_IDS.map((id) => planById.get(id)).filter(
    (p): p is PlanView => p != null,
  )
  const maxAnnualSavings = primaryPlans.reduce(
    (max, p) => Math.max(max, annualSavingsUsd(p.priceUsd, p.annualPriceUsd)),
    0,
  )
  const annualSavingsHint =
    maxAnnualSavings > 0
      ? `Save up to $${formatUsd(maxAnnualSavings)} per year on annual billing`
      : null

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
    const consentMissing = !subTermsChecked || !subUsChecked
    const disabled =
      !usPurchasesAllowed ||
      isCurrent ||
      !ready(plan) ||
      busyPlan !== null ||
      consentMissing
    const describedBy = consentMissing ? SUB_CONSENT_STATUS_ID : undefined
    const subscribeButton = !usPurchasesAllowed ? (
      <UsPurchaseBlockedNotice className="w-full" />
    ) : isFeatured ? (
      <PrimaryAction
        disabled={disabled}
        className={readableFeaturedDisabledClass}
        aria-describedby={describedBy}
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
        className={`w-full min-h-11 text-base font-display tracking-wide border-0 btn-rune ${readableDisabledClass}`}
        variant="outline"
        disabled={disabled}
        aria-describedby={describedBy}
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
        className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-6"
      >
        <div className="flex items-center justify-between mb-1 gap-3">
          <h2 className="font-display text-lg break-words">{plan.name}</h2>
          {isCurrent ? (
            <Badge className="bg-primary/15 text-primary border border-primary/40">Current</Badge>
          ) : isFeatured ? (
            <Badge className="bg-primary text-primary-foreground">Most popular</Badge>
          ) : null}
        </div>
        <p className="text-base text-muted-foreground mb-4 break-words">{plan.blurb}</p>
        <p className="mb-1">
          <span className="font-display text-4xl font-bold">${formatUsd(displayPrice(plan))}</span>
          <span className="text-base text-muted-foreground">{interval === "year" ? " /year" : " /month"}</span>
        </p>
        {interval === "year" && (
          <p className="text-base text-muted-foreground mb-2">
            ${formatUsd(displayPrice(plan) / 12)}/mo equivalent · save $
            {formatUsd(annualSavingsUsd(plan.priceUsd, plan.annualPriceUsd))}/year
          </p>
        )}
        <p className="text-base text-muted-foreground mb-5">{plan.aiTurnsPerMonth.toLocaleString()} AI turns / month</p>
        <ul className="space-y-2 mb-6 flex-1">
          {plan.perks.map((perk) => (
            <li key={perk} className="flex items-start gap-2 text-base text-foreground">
              <Check className="size-3.5 text-primary shrink-0 mt-1" />
              {perk}
            </li>
          ))}
        </ul>
        {subscribeButton}
        {usPurchasesAllowed && consentMissing && !isCurrent ? (
          <p className="mt-2 text-sm text-foreground">{SUB_CONSENT_STATUS}</p>
        ) : null}
      </div>
    )
  }

  return (
    <PageFrame width="page">
      <div className="mx-auto min-w-0 max-w-xl space-y-6 overflow-x-hidden pb-[max(1.5rem,calc(1.5rem+var(--eldoria-cookie-banner-height,0px)+env(safe-area-inset-bottom)))] lg:max-w-5xl">
        <div className="mx-auto min-w-0 max-w-xl space-y-6">
        <div className="flex min-w-0 flex-wrap gap-4">
          <QuietLink href="/">Lobby</QuietLink>
          <QuietLink href="/account">Account</QuietLink>
        </div>

        <header className="min-w-0 space-y-3">
          <h1 className="font-display text-3xl break-words">Plans</h1>
          <p className="text-base text-muted-foreground break-words">
            Play free with {freeTurns} gentle turns each day. Paid plans refill every calendar month. Yearly billing
            saves about two months and does not add a year of turns at once.
          </p>
          <BillingIntervalToggle
            value={interval}
            onChange={setInterval}
            annualSavingsHint={annualSavingsHint}
          />
        </header>

        {!usPurchasesAllowed ? <UsPurchaseBlockedNotice /> : null}

        {usPurchasesAllowed ? (
          <div className="space-y-3">
            {!subTermsChecked || !subUsChecked ? (
              <p id={SUB_CONSENT_STATUS_ID} className="text-sm text-foreground" role="status">
                {SUB_CONSENT_STATUS}
              </p>
            ) : null}
            <CheckoutDualConsent
              subscription
              termsChecked={subTermsChecked}
              usChecked={subUsChecked}
              onTermsCheckedChange={setSubTermsChecked}
              onUsCheckedChange={setSubUsChecked}
            />
          </div>
        ) : null}

        <div className="space-y-4">
          {primaryPlans.map((plan, i) =>
            renderPlanCard(plan, {
              featured: plan.id === featuredPlanId,
              index: i,
            }),
          )}
        </div>

        <PricingDisclosure id="torchlight" title={pack.name}>
            <p className="text-base text-muted-foreground break-words">{pack.blurb}</p>
            <p>
              <span className="font-display text-3xl">${formatUsd(pack.priceUsd)}</span>
              <span className="text-base text-muted-foreground"> once</span>
            </p>
            {usPurchasesAllowed ? (
              <CheckoutDualConsent
                subscription={false}
                termsChecked={onceTermsChecked}
                usChecked={onceUsChecked}
                onTermsCheckedChange={setOnceTermsChecked}
                onUsCheckedChange={setOnceUsChecked}
              />
            ) : null}
            {!usPurchasesAllowed ? (
              <UsPurchaseBlockedNotice className="w-full" />
            ) : (
              <Button
                variant="outline"
                className={`min-h-11 w-full text-base ${readableDisabledClass}`}
                disabled={!pack.checkoutReady || busyPlan !== null || !onceTermsChecked || !onceUsChecked}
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
            )}
        </PricingDisclosure>

        {keepsakes.length > 0 ? (
          <PricingDisclosure id="keepsakes" title="Keepsake packs">
              <p className="text-base text-muted-foreground break-words">
                Cosmetic accents for portraits, journals, and hero cards. No extra story turns.
              </p>
              {usPurchasesAllowed ? (
                <div className="space-y-3">
                  {!onceTermsChecked || !onceUsChecked ? (
                    <p className="text-sm text-foreground" role="status">
                      Check both purchase agreement boxes before checkout.
                    </p>
                  ) : null}
                  <CheckoutDualConsent
                    subscription={false}
                    termsChecked={onceTermsChecked}
                    usChecked={onceUsChecked}
                    onTermsCheckedChange={setOnceTermsChecked}
                    onUsCheckedChange={setOnceUsChecked}
                  />
                </div>
              ) : null}
              {keepsakes.map((item) => {
                const busy = busyPlan === `keepsake:${item.id}`
                return (
                  <div key={item.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
                    <h3 className="font-display text-lg break-words">{item.name}</h3>
                    <p className="text-base text-muted-foreground break-words">{item.blurb}</p>
                    <p>
                      <span className="font-display text-2xl">${formatUsd(item.priceUsd)}</span>
                      <span className="text-base text-muted-foreground"> once</span>
                    </p>
                    {!usPurchasesAllowed ? (
                      <UsPurchaseBlockedNotice className="w-full" />
                    ) : (
                      <Button
                        variant="outline"
                        className={`min-h-11 w-full text-base ${readableDisabledClass}`}
                        disabled={
                          !item.checkoutReady ||
                          busyPlan !== null ||
                          !onceTermsChecked ||
                          !onceUsChecked
                        }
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
                    )}
                  </div>
                )
              })}
          </PricingDisclosure>
        ) : null}

        {morePlans.length > 0 ? (
          <PricingDisclosure id="more-plans" title="More plans">
              {morePlans.map((plan, i) => renderPlanCard(plan, { index: primaryPlans.length + i }))}
          </PricingDisclosure>
        ) : null}
        </div>

        <PricingCompare model={comparison} interval={interval} />

        <div className="mx-auto min-w-0 max-w-xl space-y-6">
        <PricingFaq items={faqs} />

        <QuietLink href="/faq">Help and players guide</QuietLink>

        <p className="text-base text-muted-foreground break-words">
          Secure payments by Stripe. All sales are final and non-refundable. Cancel your subscription anytime from Account;
          you keep access through the period you already paid for.
        </p>
        <SiteFooter />
        </div>
      </div>
    </PageFrame>
  )
}