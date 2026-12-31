import type { TurnCount } from "@/components/story/types"
import styles from "@/components/story/story.module.css"

export function TurnCounter({ turns }: { turns: TurnCount }) {
  const used = Number.isFinite(turns.used) ? Math.max(0, Math.floor(turns.used)) : 0
  const limit =
    turns.limit == null || !Number.isFinite(turns.limit) ? null : Math.max(0, Math.floor(turns.limit))
  const label = limit == null ? `Turn ${used}` : `${used} / ${limit} turns`

  return (
    <p
      className={styles.turnCounter}
      data-testid="turn-counter"
      data-used={String(used)}
      data-limit={limit == null ? "" : String(limit)}
    >
      {label}
    </p>
  )
}
