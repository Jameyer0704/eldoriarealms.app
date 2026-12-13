import Link from "next/link"
import type { OperatorKpis } from "@/lib/admin"
import { formatOperatorSpend } from "@/lib/admin/operator-math"

function KpiCard({
  label,
  value,
  hint,
  href,
}: {
  label: string
  value: string
  hint?: string
  href?: string
}) {
  const body = (
    <>
      <p className="eyebrow text-muted-foreground">{label}</p>
      <p className="font-display text-2xl font-bold text-gilt tabular-nums break-words">{value}</p>
      {hint ? <p className="text-xs text-muted-foreground mt-1 break-words">{hint}</p> : null}
    </>
  )
  const className = "panel-ornate p-4 min-w-0 min-h-11 block"
  if (!href) return <div className={className}>{body}</div>
  return (
    <Link href={href} className={className}>
      {body}
    </Link>
  )
}

export function OperatorOverview({ kpis }: { kpis: OperatorKpis }) {
  const spend = formatOperatorSpend(kpis.spend)
  return (
    <section className="space-y-4 min-w-0" aria-label="Operator">
      <h2 className="font-display text-xl text-gilt">Operator</h2>
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 min-w-0">
        <KpiCard
          label="Active sessions"
          value={String(kpis.activeSessions24h)}
          hint="Sessions with a game event in the last 24 hours."
        />
        <KpiCard
          label="New signups"
          value={String(kpis.newSignups24h)}
          hint="Registered accounts in the last 24 hours."
        />
        <KpiCard
          label="Today's AI spend"
          value={spend.unavailable ? "Unavailable" : spend.globalLine}
          hint={
            spend.unavailable
              ? "Daily spend is unavailable right now."
              : [spend.freeLine, spend.status].filter(Boolean).join(" ")
          }
          href="/admin/margins"
        />
        <KpiCard
          label="Open reports"
          value={String(kpis.openReports)}
          hint="Stored reports. Nothing marks one closed."
          href="/admin/reports"
        />
        <KpiCard
          label="Pending payouts"
          value={String(kpis.pendingPayouts)}
          hint="Waiting for approval."
          href="/admin/affiliates"
        />
      </div>
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 min-w-0">
        <Link href="/admin/margins" className="panel-ornate p-4 min-h-11 min-w-0 break-words">
          Margins
        </Link>
        <Link href="/admin/affiliates" className="panel-ornate p-4 min-h-11 min-w-0 break-words">
          Affiliates
        </Link>
        <Link href="/admin/reports" className="panel-ornate p-4 min-h-11 min-w-0 break-words">
          Reports
        </Link>
        <a
          href="/api/health"
          target="_blank"
          rel="noreferrer"
          className="panel-ornate p-4 min-h-11 min-w-0 break-words"
        >
          Health
        </a>
      </div>
    </section>
  )
}