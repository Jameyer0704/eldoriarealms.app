import type { LobbyRecap } from "@/app/actions/retention-actions"

export function StreakRecapCard({ recap }: { recap: LobbyRecap }) {
  if (recap.streak === 0 && !recap.quote) return null

  return (
    <section className="rounded-xl border border-primary/20 bg-primary/[0.03] p-3 space-y-2">
      {recap.streak > 0 && (
        <p className="text-sm font-medium text-foreground">
          {recap.continuesToday
            ? `Day ${recap.streak} in Eldoria`
            : `Your ${recap.streak}-day streak is waiting. Play today to keep it.`}
        </p>
      )}
      {recap.quote ? (
        <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">{recap.quote}</p>
      ) : null}
      {(recap.characterName || recap.chapterTitle) && (
        <p className="text-xs text-muted-foreground">
          {[recap.characterName, recap.chapterTitle].filter(Boolean).join(" · ")}
        </p>
      )}
    </section>
  )
}