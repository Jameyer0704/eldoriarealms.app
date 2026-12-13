"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { Flame, Sparkles } from "lucide-react"
import { getMyQuota, getPartyTurnQuota, type QuotaView } from "@/app/actions/billing-actions"
import { InviteFriendCard } from "@/components/growth/invite-friend-card"

/**
 * Compact AI-turn quota meter for the in-game HUD. Refreshes on mount and
 * whenever `refreshKey` changes (the game board bumps it after each action).
 * Surfaces an upgrade nudge at 80% of a finite limit.
 */
export function QuotaMeter({
  refreshKey,
  onUpgrade,
  sessionId,
}: {
  refreshKey?: number
  onUpgrade?: () => void
  sessionId?: string
}) {
  const [quota, setQuota] = useState<(QuotaView & { payer?: "you" | "host" }) | null>(null)

  const load = useCallback(async () => {
    try {
      setQuota(sessionId ? await getPartyTurnQuota(sessionId) : await getMyQuota())
    } catch {
      /* non-critical HUD element */
    }
  }, [sessionId])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  if (!quota) return null

  const unlimited = quota.limit === null
  const exhausted = !unlimited && quota.used >= (quota.limit ?? 0)

  const nudgeLabel = exhausted
    ? quota.window === "day"
      ? "Today's free turns are used"
      : "This month's turns are used — upgrade to keep playing"
    : "Keep the story going"

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Flame className="size-3.5 text-primary" />
          {quota.payer === "host"
            ? "Party turns"
            : quota.window === "day"
              ? "Free turns today"
              : "AI turns this month"}
        </span>
        <span className={exhausted ? "text-destructive font-medium" : "text-muted-foreground"}>
          {quota.used}
          {unlimited ? " · unlimited" : ` / ${quota.limit}`}
        </span>
      </div>

      {quota.window === "day" && !unlimited && quota.limit != null && (
        <p className="text-[11px] text-muted-foreground">
          {quota.limit} free turns, back at midnight UTC
        </p>
      )}

      {!unlimited && (
        <div className="h-1.5 rounded-full bg-[oklch(0.2_0.014_55)] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              quota.pct >= 90 ? "bg-destructive" : quota.pct >= 80 ? "bg-amber-500" : "bg-primary"
            }`}
            style={{ width: `${quota.pct}%` }}
          />
        </div>
      )}

      {quota.credits > 0 && (
        <p className="text-[11px] text-muted-foreground">
          {quota.credits} banked turns ready after this allowance
        </p>
      )}

      {(quota.nearLimit || exhausted) &&
        (onUpgrade ? (
          <button
            type="button"
            className="flex min-h-11 w-full items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors text-left"
            onClick={onUpgrade}
          >
            <Sparkles className="size-3" />
            {nudgeLabel}
          </button>
        ) : (
          <Link
            href="/pricing"
            className="flex min-h-11 items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors"
          >
            <Sparkles className="size-3" />
            {nudgeLabel}
          </Link>
        ))}
      <InviteFriendCard variant="compact" />
    </div>
  )
}