import { placeLabel } from "@/lib/game/place-label"
import { BookOpen, Check, ChevronDown, Compass } from "lucide-react"
import type { VoyageJournal } from "@/lib/game/voyage-journal"
import styles from "./voyage-log.module.css"

export function VoyageLog({
  voyage,
  expanded = false,
}: {
  voyage: VoyageJournal
  expanded?: boolean
}) {
  return (
    <section className={styles.log} aria-label="Voyage through Llerivalen">
      <div className={styles.goal}>
        <Compass size={20} aria-hidden />
        <div>
          <b>{voyage.atCourt ? "A lead at court" : "Your next move"}</b>
          <div>{placeLabel(voyage.goal)}</div>
          {voyage.market && (
            <aside className={styles.market} aria-label="Optional visit">
              <b>{voyage.market} · No turn spent</b>
              Open The Glass Finch in the Tideglass journal to meet Edda Noll.
            </aside>
          )}
        </div>
      </div>
      {voyage.chapters.map((chapter, index) => {
        const Icon = chapter.complete ? Check : BookOpen
        return (
          <details
            key={chapter.name}
            open={(expanded && index === voyage.chapters.length - 1) || !chapter.complete}
            className={styles.chapter}
          >
            <summary>
              <Icon size={17} aria-hidden />
              <span>
                {chapter.name}
                <small>{chapter.complete ? "Complete" : "In progress"}</small>
              </span>
              <ChevronDown size={17} aria-hidden />
            </summary>
            <ol>
              {chapter.entries.map((entry) => (
                <li key={entry.watch}>
                  <b>
                    {entry.watch} · {placeLabel(entry.place)}
                  </b>
                  {entry.text}
                </li>
              ))}
              {!chapter.entries.length && <li>Your first choice will be recorded here.</li>}
            </ol>
          </details>
        )
      })}
    </section>
  )
}
