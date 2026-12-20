"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { sanitizeCampaign } from "@/lib/affiliates/code"
import { formatUsdFromCents } from "@/lib/affiliates/format"
import type { AffiliateDashboard } from "@/lib/affiliates/queries"
import { StatementCards } from "@/components/affiliates/statement-cards"
import { Button } from "@/components/ui/button"
import { MIN_PAYOUT_CENTS } from "@/lib/affiliates/constants"
import { AFFILIATE_PROMO_DISCLOSURE, type AffiliatePromoPlanRow } from "@/lib/affiliates/promo-kit"
import { PromoKitCard } from "@/components/affiliates/promo-kit-card"
import { PrimaryAction } from "@/components/ui/primary-action"

type View =
  | { kind: "apply" }
  | { kind: "status"; status: "pending" | "paused" | "banned" }
  | { kind: "dashboard"; dash: AffiliateDashboard }

export function AffiliatePortal(props: {
  view: View
  openPayout?: boolean
  plans?: AffiliatePromoPlanRow[]
}) {
  if (props.view.kind === "apply") return <ApplyView />
  if (props.view.kind === "status") return <StatusView status={props.view.status} />
  return <DashboardView dash={props.view.dash} plans={props.plans ?? []} />
}

function StatusView({ status }: { status: "pending" | "paused" | "banned" }) {
  const copy =
    status === "pending"
      ? "Application received. An admin will review it."
      : status === "paused"
        ? "Your affiliate account is paused. Contact support@validatedhire.com if you have questions."
        : "Your affiliate account is not active."

  return (
    <div className="panel-ornate p-6 space-y-3">
      <h1 className="font-display text-2xl text-gilt">Affiliate program</h1>
      <p className="text-sm text-muted-foreground">{copy}</p>
      {status === "pending" && (
        <Link href="/affiliate-terms" className="inline-flex min-h-11 items-center text-sm text-primary underline">
          Affiliate Program Terms
        </Link>
      )}
    </div>
  )
}

function ApplyView() {
  const [accept, setAccept] = useState(false)
  const [payoutMethod, setPayoutMethod] = useState("")
  const [payoutHandle, setPayoutHandle] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/affiliates/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          acceptTerms: accept,
          payoutMethod: payoutMethod || undefined,
          payoutHandle: payoutHandle || undefined,
        }),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) {
        setError(data.error ?? "Could not submit")
        return
      }
      setDone(true)
    } catch {
      setError("Network error")
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return <StatusView status="pending" />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl text-gilt">Apply to become an affiliate.</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Earn 25% of net profit from players you refer. Commissions stay in a 45-day hold, and payouts require at least
          $50. Eldoria approves every payout manually — nothing is sent automatically.
        </p>
      </div>
      <Link href="/affiliate-terms" className="inline-flex min-h-11 items-center text-sm text-primary underline">
        Affiliate Program Terms
      </Link>
      <label className="flex gap-3 items-start text-sm min-h-11">
        <input
          type="checkbox"
          className="mt-1 size-5"
          checked={accept}
          onChange={(e) => setAccept(e.target.checked)}
        />
        <span>I agree to the Affiliate Program Terms</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm space-y-1">
          <span className="text-muted-foreground">Payout method (optional)</span>
          <select
            className="w-full min-h-11 text-base rounded-md border border-primary/20 bg-background px-3"
            value={payoutMethod}
            onChange={(e) => setPayoutMethod(e.target.value)}
          >
            <option value="">Choose later</option>
            <option value="ach">ACH</option>
            <option value="paypal">PayPal</option>
            <option value="wise">Wise</option>
          </select>
        </label>
        <label className="text-sm space-y-1">
          <span className="text-muted-foreground">Payout handle (optional)</span>
          <input
            className="w-full min-h-11 text-base rounded-md border border-primary/20 bg-background px-3"
            value={payoutHandle}
            onChange={(e) => setPayoutHandle(e.target.value)}
            placeholder="email or account id"
          />
        </label>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <PrimaryAction disabled={!accept || busy} onClick={() => void submit()}>
        Apply
      </PrimaryAction>
    </div>
  )
}

function copyText(text: string) {
  void navigator.clipboard.writeText(text)
}

function DashboardView({
  dash,
  plans,
}: {
  dash: AffiliateDashboard
  plans: AffiliatePromoPlanRow[]
}) {
  const [campaign, setCampaign] = useState("")
  const safeCampaign = useMemo(() => sanitizeCampaign(campaign), [campaign])
  const campaignUrl = safeCampaign ? `${dash.referralPath}?c=${safeCampaign}` : dash.referralPath

  const openPayout = dash.payouts.some((p) => p.status === "pending_approval" || p.status === "approved")
  const canRequest =
    dash.payableCents >= MIN_PAYOUT_CENTS &&
    dash.w9Status !== "missing" &&
    !!dash.payoutMethod &&
    !openPayout

  let payoutBlockReason = ""
  if (dash.payableCents < MIN_PAYOUT_CENTS) payoutBlockReason = "Payable balance is under $50"
  else if (dash.w9Status === "missing") payoutBlockReason = "A tax form is required before a payout"
  else if (!dash.payoutMethod) payoutBlockReason = "Add a payout method"
  else if (openPayout) payoutBlockReason = "A payout is already open"

  const [payoutBusy, setPayoutBusy] = useState(false)
  const [payoutMsg, setPayoutMsg] = useState<string | null>(null)

  async function requestPayout() {
    setPayoutBusy(true)
    setPayoutMsg(null)
    try {
      const res = await fetch("/api/affiliates/payouts/request", { method: "POST" })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) {
        setPayoutMsg(data.error ?? "Could not request payout")
        return
      }
      setPayoutMsg("Payout requested. An admin will review it.")
      window.location.reload()
    } catch {
      setPayoutMsg("Network error")
    } finally {
      setPayoutBusy(false)
    }
  }

  const kpis = [
    { label: "Clicks", value: String(dash.clicks) },
    { label: "Signups", value: String(dash.signups) },
    { label: "Paid conversions", value: String(dash.paidConversions) },
    { label: "Pending (in 45-day hold)", value: formatUsdFromCents(dash.pendingCents) },
    { label: "Payable", value: formatUsdFromCents(dash.payableCents) },
    { label: "Lifetime paid", value: formatUsdFromCents(dash.lifetimePaidCents) },
  ]

  return (
    <div className="space-y-8">
      <MotionHeader dash={dash} />

      <div className="space-y-3">
        <label className="text-sm text-muted-foreground">Your referral link</label>
        <input readOnly className="w-full min-h-11 text-base rounded-md border border-primary/20 bg-background px-3" value={dash.referralPath} />
        <PrimaryAction type="button" onClick={() => copyText(dash.referralPath)}>
          Copy your link
        </PrimaryAction>
        <input
          className="w-full min-h-11 text-base rounded-md border border-primary/20 bg-background px-3"
          placeholder="tiktok-bio"
          value={campaign}
          onChange={(e) => setCampaign(e.target.value)}
        />
        <p className="text-xs text-muted-foreground break-all">{campaignUrl}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => copyText(campaignUrl)}>
          Copy campaign link
        </Button>
      </div>

      <details className="min-w-0">
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-base text-muted-foreground [&::-webkit-details-marker]:hidden">
          Promo kit
        </summary>
        <div className="mt-3">
          <PromoKitCard referralUrl={dash.referralPath} plans={plans} />
        </div>
      </details>

      <div className="panel-ornate p-4 space-y-2">
        <p className="text-sm">{AFFILIATE_PROMO_DISCLOSURE}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={() => copyText(AFFILIATE_PROMO_DISCLOSURE)}
        >
          Copy disclosure
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="panel-ornate p-4">
            <p className="eyebrow text-muted-foreground">{k.label}</p>
            <p className="font-display text-2xl text-gilt">{k.value}</p>
          </div>
        ))}
      </div>

      <StatementCards months={dash.months} />

      {dash.tier === "director" && (
        <section className="space-y-4">
          <h2 className="font-display text-xl text-gilt">Team</h2>
          {dash.campaigns.length > 0 && (
            <ApplicationConsoleCampaignTable campaigns={dash.campaigns} />
          )}
          {dash.team && dash.team.length > 0 ? (
            <div className="space-y-2">
              {dash.team.map((t) => (
                <div key={t.code} className="panel-ornate p-3 text-sm flex flex-wrap gap-x-4 gap-y-1">
                  <span className="font-medium">{t.code}</span>
                  <span className="text-muted-foreground">{t.status}</span>
                  <span>{t.clicks} clicks</span>
                  <span>{t.signups} signups</span>
                  <span>{t.paidConversions} paid</span>
                  <span className="text-gilt">{formatUsdFromCents(t.commissionCents)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No team members yet.</p>
          )}
          <p className="text-xs text-muted-foreground">
            Team commission is theirs. It is not added to your payable balance.
          </p>
        </section>
      )}

      <section className="space-y-3 panel-ornate p-4">
        <h2 className="font-display text-lg text-gilt">Payout</h2>
        <Button type="button" variant="outline" className="min-h-11" disabled={!canRequest || payoutBusy} onClick={() => void requestPayout()}>
          Request payout
        </Button>
        {!canRequest && payoutBlockReason && <p className="text-sm text-muted-foreground">{payoutBlockReason}</p>}
        {payoutMsg && <p className="text-sm text-primary">{payoutMsg}</p>}
        <ul className="space-y-2 text-sm">
          {dash.payouts.map((p) => (
            <li key={p.id} className="border-b border-primary/10 pb-2">
              {formatUsdFromCents(p.amountCents)} · {p.status} ·{" "}
              {new Date(p.requestedAt).toLocaleDateString()}
              {p.referenceNote ? ` · ${p.referenceNote}` : ""}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function MotionHeader({ dash }: { dash: AffiliateDashboard }) {
  return (
    <div className="flex flex-wrap items-center gap-3 justify-between">
      <h1 className="font-display text-2xl text-gilt">Affiliate program</h1>
      <span className="text-xs uppercase tracking-wide px-3 py-1 rounded-full border border-primary/25 text-muted-foreground">
        {dash.status} · {dash.tier}
      </span>
    </div>
  )
}

function ApplicationConsoleCampaignTable({
  campaigns,
}: {
  campaigns: AffiliateDashboard["campaigns"]
}) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-muted-foreground text-left">
          <th className="py-1">Campaign</th>
          <th>Clicks</th>
          <th>Signups</th>
          <th>Commission</th>
        </tr>
      </thead>
      <tbody>
        {campaigns.map((c) => (
          <tr key={c.campaign}>
            <td className="py-1">{c.campaign}</td>
            <td>{c.clicks}</td>
            <td>{c.signups}</td>
            <td>{formatUsdFromCents(c.commissionCents)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}