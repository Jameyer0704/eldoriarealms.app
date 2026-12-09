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

interface PricingClientProps {
  plans: PlanView[]
  currentTier: string
  isSignedIn: boolean
  freeTurns: number
  pack: PackView
  featuredPlanId: string
}

const COMPARE_ROWS: { label: string; key: keyof PlanView["limits"] | "turns" }[] = [
  { label: "AI story turns / month", key: "turns" },
  { label: "Scene illustrations / month", key: "sceneImagesPerMonth" },
  { label: "Portrait previews / month", key: "portraitsPerMonth" },
  { label: "Saved adventures", key: "savedAdventures" },
  { label: "Character slots", key: "characterSlots" },
  { label: "Story memory (chars)", key: "storyMemoryChars" },
  { label: "Turn rollover", key: "turnRolloverPercent" },
  { label: "Priority DM speed", key: "priorityDm" },
  { label: "Premium narrator voices", key: "premiumNarratorVoices" },
]

export function PricingClient({
  plans,
  currentTier,
  isSignedIn,
  freeTurns,
  pack,
  featuredPlanId,
}: PricingClientProps) {
  const router = useRouter()
  const [interval, setInterval] = useState<BillingInterval>("month")
  const [busyPlan, setBusyPlan] = useState<string | null>(null)

  const handleSubscribe = async (planId: string) => {
    if (!isSignedIn) {
      router.push(`/signup?next=${encodeURIComponent("/pricing")}`)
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

  const handlePack = async () => {
    if (!isSignedIn) {
      router.push(`/signup?next=${encodeURIComponent("/pricing")}`)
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

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-10">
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
            Mature Mode stays free for attested 21+ accounts and is never sold here. Plans are for turns, art, voice,
            and library space.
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

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
          {plans.map((plan, i) => {
            const isCurrent = plan.id === currentTier
            const isFeatured = plan.id === featuredPlanId
            return (
              <div
                key={plan.id}
                id={`plan-${plan.id}`}
                className={`panel-ornate panel-ornate--hover flex flex-col p-6 reveal reveal-${Math.min(i + 3, 6)} ${
                  isFeatured
                    ? "lg:-mt-3 lg:mb-3 shadow-[0_0_50px_-12px_oklch(0.78_0.13_80/0.35)]"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <h2 className={`font-display text-lg tracking-wide ${isFeatured ? "text-gilt" : ""}`}>
                    {plan.name}
                  </h2>
                  {isCurrent ? (
                    <Badge className="bg-primary/15 text-primary border border-primary/40">Current</Badge>
                  ) : isFeatured ? (
                    <Badge className="bg-primary text-primary-foreground">Most popular</Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground italic mb-4">{plan.blurb}</p>
                <p className="mb-1">
                  <span className="font-display text-4xl font-bold">${displayPrice(plan)}</span>
                  <span className="text-sm text-muted-foreground">
                    {interval === "year" ? " /year" : " /month"}
                  </span>
                </p>
                {interval === "year" && (
                  <p className="text-[11px] text-amber-200/90 mb-2">
                    ~${(displayPrice(plan) / 12).toFixed(0)}/mo · 2 months free vs monthly
                  </p>
                )}
                <p className="text-xs text-primary mb-5">
                  {plan.aiTurnsPerMonth.toLocaleString()} AI turns / month
                </p>
                <ul className="space-y-2 mb-6 flex-1">
                  {plan.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-sm text-foreground/85">
                      <Check className="size-3.5 text-primary shrink-0 mt-1" />
                      {perk}
                    </li>
                  ))}
                </ul>
                <Button
                  className={`w-full h-11 font-display tracking-wide border-0 ${
                    isCurrent ? "btn-rune" : isFeatured ? "btn-ember" : "btn-rune"
                  }`}
                  variant={isCurrent || !isFeatured ? "outline" : "default"}
                  disabled={isCurrent || !ready(plan) || busyPlan !== null}
                  onClick={() => handleSubscribe(plan.id)}
                >
                  {isCurrent ? (
                    "Your Plan"
                  ) : !ready(plan) ? (
                    "Unavailable"
                  ) : busyPlan === checkoutPlanId(plan.id as "basic", interval) ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" />
                      Opening checkout...
                    </>
                  ) : isSignedIn ? (
                    "Subscribe"
                  ) : (
                    "Sign Up to Subscribe"
                  )}
                </Button>
              </div>
            )
          })}
        </div>

        <div className="panel-ornate p-4 sm:p-6 overflow-x-auto reveal reveal-4">
          <h2 className="font-display text-lg text-gilt mb-4">Compare plans</h2>
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-border/60">
                <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Included</th>
                {plans.map((p) => (
                  <th key={p.id} className="text-center py-2 px-2 font-display text-gilt">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.key} className="border-b border-border/40">
                  <td className="py-2 pr-4 text-muted-foreground">{row.label}</td>
                  {plans.map((p) => (
                    <td key={p.id} className="text-center py-2 px-2">
                      {formatCompareCell(p, row.key)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="text-center text-xs text-muted-foreground/70 pb-6 space-y-2">
          <p>Secure payments by Stripe. Cancel anytime; you keep access through the period you paid for.</p>
          <nav className="flex flex-wrap justify-center gap-3">
            <Link href="/terms" className="hover:text-primary transition-colors">
              Terms
            </Link>
            <span aria-hidden>·</span>
            <Link href="/privacy" className="hover:text-primary transition-colors">
              Privacy
            </Link>
            <span aria-hidden>·</span>
            <Link href="/refunds" className="hover:text-primary transition-colors">
              Refunds
            </Link>
          </nav>
        </div>
      </div>
    </div>
  )
}

function formatCompareCell(plan: PlanView, key: (typeof COMPARE_ROWS)[number]["key"]): string {
  if (key === "turns") return plan.aiTurnsPerMonth.toLocaleString()
  const v = plan.limits[key]
  if (typeof v === "boolean") return v ? "Yes" : "—"
  if (key === "turnRolloverPercent") return v > 0 ? `${v}%` : "—"
  return String(v)
}