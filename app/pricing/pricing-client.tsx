"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { authClient } from "@/lib/auth-client"
import { toast } from "sonner"
import { Check, Sparkles } from "lucide-react"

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
    <div className="min-h-dvh bg-background text-foreground px-4 py-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <span className="text-xs font-medium text-primary">Eldoria</span>
          </div>
          <h1 className="font-display text-3xl font-bold">Choose your destiny</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Subscriptions fund the AI Dungeon Master. Free accounts get {freeTurns} AI turns per
            month; every tier unlocks more of the realm.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentTier
            return (
              <Card
                key={plan.id}
                className={isCurrent ? "border-primary" : "border-primary/20"}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-display text-lg">{plan.name}</CardTitle>
                    {isCurrent && <Badge>Current</Badge>}
                  </div>
                  <CardDescription>{plan.blurb}</CardDescription>
                  <p className="text-2xl font-bold">
                    ${plan.priceUsd}
                    <span className="text-sm font-normal text-muted-foreground">/mo</span>
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-1.5">
                    {plan.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2 text-xs">
                        <Check className="size-3.5 text-primary shrink-0 mt-0.5" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="w-full"
                    variant={isCurrent ? "outline" : "default"}
                    disabled={isCurrent || busyPlan !== null}
                    onClick={() => handleSubscribe(plan.id)}
                  >
                    {isCurrent
                      ? "Your plan"
                      : busyPlan === plan.id
                        ? "Opening checkout..."
                        : isSignedIn
                          ? "Subscribe"
                          : "Sign up to subscribe"}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="hover:underline">Back to the lobby</Link>
          {" · "}
          <Link href="/account" className="hover:underline">Manage subscription</Link>
        </p>
      </div>
    </div>
  )
}
