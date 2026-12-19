"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import type { DirectorDashboard } from "@/lib/affiliates/director-queries"
import { formatUsdFromCents } from "@/lib/affiliates/format"
import styles from "@/components/admin/referral-panel.module.css"

export function ReferralPanel({ dashboard }: { dashboard: DirectorDashboard }) {
  const router = useRouter()
  const [code, setCode] = useState("")
  const [label, setLabel] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  async function post(body: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch("/api/admin/referrals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        setError(data?.error ?? "request_failed")
        return
      }
      setCode("")
      setLabel("")
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(url)
      setTimeout(() => setCopied((c) => (c === url ? null : c)), 2000)
    } catch {
      setError("copy_failed")
    }
  }

  const owed = dashboard.totals.owedCents

  return (
    <div className={`${styles.wrap} bg-background text-primary overflow-x-hidden`}>
      <header>
        <h1 className="font-display text-xl">Referral tracking</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Amounts owed. This page does not send money.
        </p>
      </header>

      <section className={styles.card}>
        <h2 className="text-sm font-medium mb-3">New code</h2>
        <div className={styles.row}>
          <label className={styles.field}>
            <span className="text-xs text-muted-foreground">New code</span>
            <input
              className={`${styles.input} min-h-11`}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className={styles.field}>
            <span className="text-xs text-muted-foreground">Label</span>
            <input
              className={`${styles.input} min-h-11`}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          <button
            type="button"
            className={`${styles.actionBtn} min-h-11`}
            disabled={busy || !code.trim() || !label.trim()}
            onClick={() => post({ action: "create_link", code, label })}
          >
            Create link
          </button>
        </div>
        {error && <p className="text-sm text-destructive mt-2">{error}</p>}
      </section>

      <section className={styles.statGrid}>
        <div className={styles.card}>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Clicks</p>
          <p className="text-lg font-display tabular-nums">{dashboard.totals.clicks}</p>
        </div>
        <div className={styles.card}>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Signups</p>
          <p className="text-lg font-display tabular-nums">{dashboard.totals.signups}</p>
        </div>
        <div className={styles.card}>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Conversions</p>
          <p className="text-lg font-display tabular-nums">{dashboard.totals.conversions}</p>
        </div>
        <div className={styles.card}>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Payouts owed</p>
          <p className="text-lg font-display tabular-nums">{formatUsdFromCents(owed)}</p>
        </div>
      </section>

      {dashboard.links.length === 0 ? (
        <p className="text-sm text-muted-foreground">No referral codes yet.</p>
      ) : (
        <ul className="space-y-3 min-w-0">
          {dashboard.links.map((link) => (
            <li key={link.linkId ?? link.code} className={styles.linkCard}>
              <div>
                <p className="font-medium">{link.label}</p>
                <p className="text-xs text-muted-foreground font-mono">{link.code}</p>
              </div>
              <p className={styles.url}>{link.url}</p>
              <div className={styles.metrics}>
                <span className={styles.metric}>
                  Clicks: <strong>{link.clicks}</strong>
                </span>
                <span className={styles.metric}>
                  Signups: <strong>{link.signups}</strong>
                </span>
                <span className={styles.metric}>
                  Conversions: <strong>{link.conversions}</strong>
                </span>
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={`${styles.actionBtn} min-h-11`}
                  onClick={() => copyUrl(link.url)}
                >
                  {copied === link.url ? "Copied" : "Copy"}
                </button>
                {link.status === "active" ? (
                  <button
                    type="button"
                    className={`${styles.actionBtn} min-h-11`}
                    disabled={busy || !link.linkId}
                    onClick={() =>
                      post({ action: "set_status", linkId: link.linkId, status: "paused" })
                    }
                  >
                    Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`${styles.actionBtn} min-h-11`}
                    disabled={busy || !link.linkId}
                    onClick={() =>
                      post({ action: "set_status", linkId: link.linkId, status: "active" })
                    }
                  >
                    Resume
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}