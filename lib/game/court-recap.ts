import type { CourtPostscript } from "./court-postscript"
import { isTideComplete, type TideSave } from "./tideglass"
import { voyageJournal } from "./voyage-journal"

// Private reader insert. Use only completed, authored beats. Do not synthesize
// transcript rows, copy player messages, or reveal a future outcome.
export function courtRecap(note: CourtPostscript, voyage?: TideSave) {
  const pages: { title: string; byline: string; prose: string }[] = []
  if (voyage && isTideComplete(voyage)) {
    for (const chapter of voyageJournal(voyage).chapters) {
      for (const entry of chapter.entries) {
        pages.push({
          title: chapter.name + " · " + entry.watch,
          byline: entry.place,
          prose: entry.text,
        })
      }
    }
  }
  if (!note) return pages
  pages.push({ title: note.heading, byline: note.name, prose: note.message })
  const clock = note.crossing
  if (clock) {
    pages.push({ title: "The borrowed hour", byline: "Lantern Quay", prose: clock.lead })
    if (clock.route) {
      const route = clock.route
      pages.push({
        title: route.title,
        byline: clock.spent ? route.after : route.landmark,
        prose: clock.spent ? route.outcome + " " + route.ending : route.outcome,
      })
    }
  }
  if (note.returnLetter)
    pages.push({
      title: "Next morning",
      byline: note.name,
      prose: note.returnLetter.news + " " + note.returnLetter.reply,
    })
  const bird = note.finch
  if (bird?.chosen)
    pages.push({
      title: "The Glass Finch",
      byline: bird.delivered ? bird.chosen.landmark : bird.place,
      prose: bird.chosen.result + (bird.delivered ? " " + bird.chosen.ending : ""),
    })
  return pages
}
