"use client"

import { useState } from "react"
import { formatUsdFromCents } from "@/lib/affiliates/format"
import type { AdminAffiliateConsoleData } from "@/lib/affiliates/admin-queries"
import { Button } from "@/components/ui/button"

export function AdminAffiliateConsole({ data }: { data: AdminAffiliateConsoleData }) {
  const [recomputeMsg, setRecomputeMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function adminAffiliate(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/affiliates/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const j = (await res.json()) as { error?: string }
      alert(j.error ?? "Request failed")
      return
    }
    window.location.reload()
  }

  async function payoutAction(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/affiliates/payouts/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const j = (await res.json()) as { error?: string }
      alert(j.error ?? "Request failed")
      return
    }
    window.location.reload()
  }

  async function recompute() {
    setBusy(true)
    setRecomputeMsg(null)
    try {
      const res = await fetch("/api/admin/affiliates/recompute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      })
      const j = (await res.json()) as { promoted?: number; clawbacks?: number; error?: string }
      if (!res.ok) {
        setRecomputeMsg(j.error ?? "Failed")
        return
      }
      setRecomputeMsg(`Promoted ${j.promoted ?? 0} statements · ${j.clawbacks ?? 0} clawbacks`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h2 className="font-display text-xl text-gilt">Pending applications</h2>
        {data.pending.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending affiliates.</p>
        ) : (
          data.pending.map((a) => (
            <AdminCard key={a.id}>
              <p className="font-medium">
                {a.code} · {a.email}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button className="min-h-11" onClick={() => void adminAffiliate(a.id, { action: "approve" })}>
                  Approve
                </Button>
                <Button className="min-h-11" variant="outline" onClick={() => void adminAffiliate(a.id, { action: "pause" })}>
                  Pause
                </Button>
                <Button className="min-h-11" variant="destructive" onClick={() => void adminAffiliate(a.id, { action: "ban" })}>
                  Ban
                </Button>
              </div>
            </AdminCard>
          ))
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl text-gilt">Active roster</h2>
        {data.active.map((a) => (
          <DirectorRow key={a.id} affiliate={a} directors={data.directors} onAction={adminAffiliate} />
        ))}
      </section>

      <section className="space-y-3">
        <Button className="min-h-11" disabled={busy} onClick={() => void recompute()}>
          Recompute last two months
        </Button>
        {recomputeMsg && <p className="text-sm text-muted-foreground">{recomputeMsg}</p>}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl text-gilt">Fraud flags</h2>
        {data.fraud.length === 0 ? (
          <p className="text-sm text-muted-foreground">None.</p>
        ) : (
          data.fraud.map((f) => (
            <AdminCard key={f.referralId}>
              <p className="text-sm">
                {f.affiliateCode} · {f.fraudReason ?? "flagged"} · {f.referredEmail} ·{" "}
                {new Date(f.attributedAt).toLocaleString()}
              </p>
              <Button
                className="min-h-11 mt-2"
                variant="outline"
                onClick={() =>
                  void adminAffiliate(f.affiliateId, { action: "clear_fraud", referralId: f.referralId })
                }
              >
                Clear flag
              </Button>
            </AdminCard>
          ))
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl text-gilt">Payout queue</h2>
        <p className="text-sm text-muted-foreground">
          Marking paid does not send money. Record the transfer you already made.
        </p>
        {data.payouts.map((p) => (
          <PayoutCard key={p.id} payout={p} onAction={payoutAction} />
        ))}
      </section>
    </div>
  )
}

function AdminCard({ children }: { children: React.ReactNode }) {
  return <div className="panel-ornate p-4">{children}</div>
}

function DirectorRow({
  affiliate,
  directors,
  onAction,
}: {
  affiliate: AdminAffiliateConsoleData["active"][0]
  directors: AdminAffiliateConsoleData["directors"]
  onAction: (id: string, body: Record<string, unknown>) => Promise<void>
}) {
  const [termMonths, setTermMonths] = useState(affiliate.termMonths?.toString() ?? "12")
  const [lifetime, setLifetime] = useState(affiliate.termMonths === null)
  const [ratePct, setRatePct] = useState(String(affiliate.commissionRateBps / 100))
  const [parentCode, setParentCode] = useState("")
  const [w9, setW9] = useState(affiliate.w9Status)

  return (
    <AdminCard>
      <p className="font-medium">
        {affiliate.code} · {affiliate.email} · {affiliate.status} · {affiliate.tier}
      </p>
      <div className="flex flex-wrap gap-2 mt-3">
        <Button className="min-h-11" variant="outline" onClick={() => void onAction(affiliate.id, { action: "pause" })}>
          Pause
        </Button>
        <Button className="min-h-11" variant="destructive" onClick={() => void onAction(affiliate.id, { action: "ban" })}>
          Ban
        </Button>
        <Button
          className="min-h-11"
          onClick={() =>
            void onAction(affiliate.id, {
              action: "make_director",
              termMonths: lifetime ? null : Number(termMonths),
              commissionRateBps: Math.round(Number(ratePct) * 100),
              parentCode: parentCode || null,
              w9Status: w9,
            })
          }
        >
          Make director
        </Button>
      </div>
      <div className="grid gap-3 mt-4 sm:grid-cols-2">
        <label className="text-sm space-y-1">
          Term months
          <input
            className="w-full min-h-11 text-base border rounded-md px-3 bg-background"
            value={termMonths}
            disabled={lifetime}
            onChange={(e) => setTermMonths(e.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 min-h-11 text-sm">
          <input type="checkbox" checked={lifetime} onChange={(e) => setLifetime(e.target.checked)} />
          Lifetime
        </label>
        <label className="text-sm space-y-1">
          Rate %
          <input
            className="w-full min-h-11 text-base border rounded-md px-3 bg-background"
            value={ratePct}
            onChange={(e) => setRatePct(e.target.value)}
          />
        </label>
        <label className="text-sm space-y-1">
          Parent director
          <select
            className="w-full min-h-11 text-base border rounded-md px-3 bg-background"
            value={parentCode}
            onChange={(e) => setParentCode(e.target.value)}
          >
            <option value="">None</option>
            {directors
              .filter((d) => d.id !== affiliate.id)
              .map((d) => (
                <option key={d.id} value={d.code}>
                  {d.code}
                </option>
              ))}
          </select>
        </label>
        <label className="text-sm space-y-1 sm:col-span-2">
          W-9
          <select
            className="w-full min-h-11 text-base border rounded-md px-3 bg-background"
            value={w9}
            onChange={(e) => setW9(e.target.value)}
          >
            <option value="missing">Missing</option>
            <option value="received">Received</option>
            <option value="not_required">Not required</option>
          </select>
        </label>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 sm:col-span-2"
          onClick={() =>
            void onAction(affiliate.id, {
              action: affiliate.status === "paused" ? "pause" : "activate",
              w9Status: w9,
            })
          }
        >
          Save W-9
        </Button>
      </div>
    </AdminCard>
  )
}

function PayoutCard({
  payout,
  onAction,
}: {
  payout: AdminAffiliateConsoleData["payouts"][0]
  onAction: (id: string, body: Record<string, unknown>) => Promise<void>
}) {
  const [note, setNote] = useState("")
  return (
    <AdminCard>
      <p className="text-sm">
        {payout.affiliateCode} · {formatUsdFromCents(payout.amountCents)} · {payout.method} · {payout.payoutHandle} ·{" "}
        {payout.status}
      </p>
      <div className="flex flex-col sm:flex-row gap-2 mt-3">
        {payout.status === "pending_approval" && (
          <Button className="min-h-11" onClick={() => void onAction(payout.id, { action: "approve" })}>
            Approve
          </Button>
        )}
        {payout.status === "approved" && (
          <>
            <input
              className="flex-1 min-h-11 text-base border rounded-md px-3 bg-background"
              placeholder="Reference note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button className="min-h-11" onClick={() => void onAction(payout.id, { action: "mark_paid", referenceNote: note })}>
              Mark paid
            </Button>
          </>
        )}
        <Button className="min-h-11" variant="outline" onClick={() => void onAction(payout.id, { action: "reject" })}>
          Reject
        </Button>
      </div>
    </AdminCard>
  )
}