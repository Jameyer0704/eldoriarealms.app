import { funnelRate, type FunnelStage } from "@/lib/growth/funnel-math"

export function FunnelCard({ stages }: { stages: FunnelStage[] }) {
  const signupCount = stages.find((s) => s.id === "signup")?.count ?? 0

  return (
    <section className="panel-ornate p-5 reveal reveal-5">
      <h2 className="font-display text-sm tracking-wide mb-4">Conversion funnel — last 30 days</h2>
      <ul className="space-y-3">
        {stages.map((stage) => (
          <li
            key={stage.id}
            className="flex items-center justify-between gap-4 text-sm min-h-11 border-b border-border/40 last:border-0 pb-2 last:pb-0"
          >
            <span>{stage.label}</span>
            <span className="tabular-nums font-medium text-gilt">
              {stage.count.toLocaleString()}
              <span className="text-muted-foreground font-normal ml-2">
                ({funnelRate(stage.count, signupCount)})
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground mt-4">
        Landing and upgrade clicks are counted only in the log, and only after analytics consent. The
        numbers here come from accounts, turns, and payments.
      </p>
    </section>
  )
}