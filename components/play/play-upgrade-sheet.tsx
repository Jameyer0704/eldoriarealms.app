"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { getPartyTurnQuota, type QuotaView } from "@/app/actions/billing-actions"
import { TurnUpgradeSheet } from "@/components/billing/turn-upgrade-sheet"
import type { UpgradePackCard, UpgradePlanCard } from "@/components/game/in-game-upgrade-modal"
import { shouldOfferTurnRefill, turnsRemaining } from "@/lib/billing/turn-remaining"

export function PlayUpgradeSheet({
  sessionId,
  isGuest,
  busy,
  quotaExceeded,
  usPurchasesAllowed = true,
  onQuotaExceededHandled,
}: {
  sessionId: string
  isGuest: boolean
  busy: boolean
  quotaExceeded: boolean
  usPurchasesAllowed?: boolean
  onQuotaExceededHandled?: () => void
}) {
  const [quotaView, setQuotaView] = useState<(QuotaView & { payer?: "you" | "host" }) | null>(null)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [billingOffers, setBillingOffers] = useState<{
    plans: UpgradePlanCard[]
    pack: UpgradePackCard
  } | null>(null)
  const turnSheetStorageFailed = useRef(false)

  const refreshQuota = useCallback(async () => {
    try {
      setQuotaView(await getPartyTurnQuota(sessionId))
    } catch {
      /* HUD */
    }
  }, [sessionId])

  useEffect(() => {
    void refreshQuota()
    void fetch("/api/billing/offers")
      .then((r) => r.json())
      .then((data) => {
        setBillingOffers({
          plans: data.plans as UpgradePlanCard[],
          pack: data.pack as UpgradePackCard,
        })
      })
      .catch(() => {})
  }, [refreshQuota])

  const remainingTurns = useMemo(() => {
    if (!quotaView) return null
    return turnsRemaining({
      used: quotaView.used,
      limit: quotaView.limit,
      credits: quotaView.credits,
    })
  }, [quotaView])

  useEffect(() => {
    if (isGuest) return
    if (!quotaView || quotaView.payer === "host") return
    if (busy) return
    const remaining = turnsRemaining({
      used: quotaView.used,
      limit: quotaView.limit,
      credits: quotaView.credits,
    })
    if (!shouldOfferTurnRefill(remaining)) return
    if (turnSheetStorageFailed.current) return
    const key = `eld-turn-sheet:${sessionId}:0`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, "1")
    } catch {
      turnSheetStorageFailed.current = true
    }
    setUpgradeOpen(true)
  }, [quotaView, sessionId, isGuest, busy])

  useEffect(() => {
    if (!quotaExceeded || isGuest) return
    setUpgradeOpen(true)
    onQuotaExceededHandled?.()
  }, [quotaExceeded, isGuest, onQuotaExceededHandled])

  if (!billingOffers || !quotaView) return null
  return (
    <TurnUpgradeSheet
      open={upgradeOpen}
      onOpenChange={setUpgradeOpen}
      returnUrl={typeof window !== "undefined" ? window.location.href : `/game/${sessionId}`}
      plans={billingOffers.plans}
      pack={billingOffers.pack}
      baselineTier={quotaView.tier}
      baselineCredits={quotaView.credits}
      remaining={remainingTurns}
      window={quotaView.window}
      onFulfillment={() => {
        void refreshQuota()
      }}
      usPurchasesAllowed={usPurchasesAllowed}
    />
  )
}
