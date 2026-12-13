import Link from "next/link"
import type { AdventurerStats } from "@/lib/game/campaign-stats"

export function CampaignStatsSummary({ stats }: { stats: AdventurerStats }) {
  const cards = [
    {
      label: "Adventures",
      value: stats.totalCampaigns.toLocaleString("en-US"),
      detail: `${stats.activeCampaigns} active · ${stats.archivedCampaigns} archived`,
    },
    {
      label: "Turns played",
      value: stats.totalTurns.toLocaleString("en-US"),
      detail: "Actions you have taken",
    },
    {
      label: "Companions met",
      value: stats.companionsMet.toLocaleString("en-US"),
      detail: "Allies who joined you",
    },
    {
      label: "Milestones",
      value: stats.unlockedMilestones.toLocaleString("en-US"),
      detail: `of ${stats.milestoneTotal}`,
    },
  ]
  return (
    <section className="min-w-0 max-w-full overflow-x-hidden space-y-3" aria-label="Adventurer stats">
      <h2 className="font-display text-xl font-semibold break-words">Your story so far</h2>
      <div className="grid grid-cols-2 gap-2 min-w-0">
        {cards.map((card) => (
          <div key={card.label} className="min-w-0 break-words rounded-lg border border-border p-3">
            <p className="text-sm text-muted-foreground break-words">{card.label}</p>
            <p className="text-2xl font-semibold tabular-nums break-words">{card.value}</p>
            <p className="text-sm text-muted-foreground break-words">{card.detail}</p>
          </div>
        ))}
      </div>
      {stats.latest ? (
        <Link
          href={`/game/${stats.latest.sessionId}`}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-primary bg-primary/10 px-3 text-base"
        >
          Resume Latest Adventure
        </Link>
      ) : (
        <p className="text-sm text-muted-foreground break-words">
          Start an adventure from the lobby to see it here.
        </p>
      )}
    </section>
  )
}