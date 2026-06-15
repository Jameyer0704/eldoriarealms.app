"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { authClient } from "@/lib/auth-client"
import { toast } from "sonner"
import { ArrowLeft, Check, Loader2 } from "lucide-react"

interface PlanView {
  id: string
  name: string
  priceUsd: number
  aiTurnsPerMonth: number | null
  blurb: string
  perks: string[]
}

interface PricingClientProps {
  plans: PlanView[]
  currentTier: string
  isSignedIn: boolean
  freeTurns: number
}

const FEATURED_PLAN = "medium"

export function PricingClient({ plans, currentTier, isSignedIn, freeTurns }: PricingClientProps) {
  const router = useRouter()
  const [busyPlan, setBusyPlan] = useState<string | null>(null)

  const handleSubscribe = async (planId: string) => {
    if (!isSignedIn) {
      router.push("/signup")
      return
    }
    setBusyPlan(planId)
    try {
      const { error } = await authClient.subscription.upgrade({
        plan: planId,
        successUrl: "/account",
        cancelUrl: "/pricing",
      })
      if (error) toast.error(error.message ?? "Could not start checkout")
    } finally {
      setBusyPlan(null)
    }
  }

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-10">
        {/* Nav */}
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

        {/* Header */}
        <div className="text-center space-y-3">
          <span className="eyebrow block reveal reveal-1">Eldoria · Living Realms</span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-gilt tracking-wide reveal reveal-2">
            Choose Your Destiny
          </h1>
          <div className="divider-ornate w-40 mx-auto reveal reveal-2" />
          <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto italic reveal reveal-3">
            Every subscription feeds the Dungeon Master&apos;s fire. Free wanderers get {freeTurns} AI
            turns each month — patrons of the realm get far more.
          </p>
        </div>

        {/* Tiers */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
          {plans.map((plan, i) => {
            const isCurrent = plan.id === currentTier
            const isFeatured = plan.id === FEATURED_PLAN
            return (
              <div
                key={plan.id}
                className={`panel-ornate panel-ornate--hover flex flex-col p-6 reveal reveal-${Math.min(i + 3, 6)} ${
                  isFeatured ? "lg:-mt-3 lg:mb-3 shadow-[0_0_50px_-12px_oklch(0.78_0.13_80/0.35)]" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <h2 className={`font-display text-lg tracking-wide ${isFeatured ? "text-gilt" : ""}`}>
                    {plan.name}
                  </h2>
                  {isCurrent ? (
                    <Badge className="bg-primary/15 text-primary border border-primary/40">Current</Badge>
                  ) : isFeatured ? (
                    <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground italic mb-4">{plan.blurb}</p>

                <p className="mb-1">
                  <span className="font-display text-4xl font-bold">${plan.priceUsd}</span>
                  <span className="text-sm text-muted-foreground"> /month</span>
                </p>
                <p className="text-xs text-primary mb-5">
                  {plan.aiTurnsPerMonth ? `${plan.aiTurnsPerMonth.toLocaleString()} AI turns / month` : "Unlimited AI turns"}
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
                  disabled={isCurrent || busyPlan !== null}
                  onClick={() => handleSubscribe(plan.id)}
                >
                  {isCurrent ? (
                    "Your Plan"
                  ) : busyPlan === plan.id ? (
                    <><Loader2 className="size-4 mr-2 animate-spin" />Opening checkout...</>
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

        <div className="text-center text-xs text-muted-foreground/70 pb-6 space-y-2">
          <p>Secure payments by Stripe · Cancel anytime from your account page</p>
          <nav className="flex flex-wrap justify-center gap-3">
            <Link href="/terms" className="hover:text-primary transition-colors">Terms</Link>
            <span aria-hidden>·</span>
            <Link href="/privacy" className="hover:text-primary transition-colors">Privacy</Link>
            <span aria-hidden>·</span>
            <Link href="/refunds" className="hover:text-primary transition-colors">Refunds</Link>
            <span aria-hidden>·</span>
            <Link href="/content-policy" className="hover:text-primary transition-colors">Content Policy</Link>
          </nav>
        </div>
      </div>
    </div>
  )
}
