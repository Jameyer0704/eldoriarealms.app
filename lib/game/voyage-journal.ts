import type { CourtPostscript } from "./court-postscript"
import { keeper } from "./bell-below"
import { nightMarketScene } from "./night-market"
import { tideCast, tidePlaces, tideView, watches, type TideSave } from "./tideglass"

// The final court move is an exit, never a visit to the next optional chapter.
// Journal indexes are the moves that actually produced an authored entry.
const sections = [
  { name: "Tideglass", start: 0, end: 4 },
  { name: "The Bell Below", start: 4, end: 8 },
  { name: "The Salt Archive", start: 8, end: 11 },
  { name: "The Witness Watch", start: 11, end: 13, optional: true },
]

export function voyageGoal(save: TideSave) {
  const view = tideView(save)
  if (view.evidence) return view.evidence.goal
  if (view.witnessWatch) return view.witnessWatch.goal
  if (view.complete) {
    switch (view.archive?.decision) {
      case "mirror":
        return "Find out who tried to buy the hidden crossings."
      case "pledge":
        return "Bring the paper fish receipt to the hearing."
      case "witness":
        return `Visit ${view.ally.name} above the archives.`
      case "shelter":
        return "Ask Seraphine about the thumbprint in your cup."
    }
    if (view.broken) return "Find someone to keep the channel lit."
    if (save.moves[7] === "sing") return `Plan your winter duet with ${view.ally.name}.`
    if (save.moves[7] === "pay") return "Trace the words of the missing song."
    return "Ask Seraphine who signed for the thirteenth name."
  }
  switch (view.step) {
    case 0:
      return "Choose who carries the register."
    case 1:
      return `Decide whether to risk the lens or trade your ${view.item?.name}.`
    case 2:
      return `Meet ${view.ally.name} under the pear trees.`
    case 3:
      return view.canRestore
        ? "Sign the joint petition or decide who sees the evidence."
        : "Decide whether to expose the forgery or protect the crossing."
    case 4:
      return "Follow the drowned bell or take the invitation to court."
    case 5:
      return view.spent
        ? "Dive for the clapper. Your relic is already spent."
        : "Dive for the clapper or melt your relic to reach it."
    case 6:
      return `Decide whether to share the last note with ${view.ally.name}.`
    case 7:
      return "Settle the toll at the quay."
    case 8:
      return "Take the tide stairs or go straight to court."
    case 9:
      return "Use the inscription to arrange the three seals."
    case 10:
      return view.archive?.correct
        ? "Decide whether to file the mirror writ or keep it."
        : view.choices.length > 1
          ? "Choose how to open a hearing or leave the page with Seraphine."
          : "Entrust the page to Seraphine to keep the crossings hidden."
    case 11:
      if (view.archive?.decision === "witness")
        return `Visit ${view.ally.name} or take the verdict to court.`
      return "Carry the verdict to the Sunken Court."
    default:
      return "Carry the verdict to the Sunken Court."
  }
}

export function voyageJournal(save: TideSave, note?: CourtPostscript) {
  const view = tideView(save)
  const chapters = sections.flatMap(({ name, start, end, optional }) => {
    if (start && view.journal.length <= start) return []
    const entries = view.journal.slice(start, optional ? undefined : end).map((text, i) => ({
      watch: watches[start + i],
      place: tidePlaces[start + i],
      text,
    }))
    return [{ name, entries, complete: view.journal.length >= end }]
  })
  let goal = voyageGoal(save)
  if (view.complete && note) {
    const scene = note.crossing
    const route = scene?.route
    const entries: { watch: string; place: string; text: string }[] = [
      { watch: "Postscript", place: note.name, text: note.heading },
    ]
    goal = note.deferred
      ? `Reply to ${note.name} when you’re ready.`
      : `Follow the clue in the postscript from ${note.name}.`
    if (scene) {
      entries.push({ watch: "Thirteenth hour", place: "Lantern Quay", text: scene.lead })
      goal = "Give the borrowed hour to the stairs or the ferry in your postscript."
    }
    if (route) {
      entries.push({ watch: route.item, place: route.landmark, text: route.outcome })
      goal = `${route.use} with the ${route.item} in your postscript.`
      if (scene?.spent && note.returnLetter) {
        entries.push({ watch: "Next morning", place: route.after, text: route.ending })
        goal = note.returnLetter.answered
          ? route.id === "stairs"
            ? "Visit the morning hearings to learn who comes forward next."
            : "Look for the lamp under the pear tree on your next visit."
          : `Read the morning letter from ${note.name} in your postscript.`
      }
    }
    chapters.push({ name: "The borrowed hour", entries, complete: !!scene?.spent })
  }
  const finch = view.complete ? note?.finch : undefined
  // An invitation is neither a visited place nor a completed chapter.
  const market = finch?.delivered && finch.chosen ? nightMarketScene(finch.chosen.id).place : undefined
  if (finch?.chosen) {
    const { chosen, delivered } = finch
    const entries: { watch: string; place: string; text: string }[] = [
      { watch: "One winding", place: finch.place, text: chosen.result },
    ]
    if (delivered) entries.push({ watch: "Return", place: chosen.landmark, text: chosen.ending })
    chapters.push({ name: "The Glass Finch", entries, complete: delivered })
    goal = delivered
      ? note?.returnLetter?.answered && finch.visit
        ? `Return to ${chosen.landmark.replace(/^The /, "the ")} in the Tideglass journal. ${finch.visit.action}.`
        : `Your letter from ${finch.name} is still open.`
      : chosen.next + " in The Glass Finch."
  } else if (finch && note?.returnLetter?.answered) {
    goal = `Open The Glass Finch at ${finch.place} and choose how to wind the bird.`
  }
  const places = [...new Set([...tidePlaces.slice(0, view.journal.length), view.place])]
  if (finch?.chosen && finch.delivered) places.push(finch.chosen.landmark)
  if (finch?.homecoming && market) {
    const { place, change, invitation } = finch.homecoming
    chapters.push({
      name: "Harbor signal",
      complete: true,
      entries: [{ watch: "Homecoming", place, text: change }],
    })
    places.push(market, place)
    goal = `${invitation} in the Tideglass journal.`
  }
  const watch = Math.min(view.second ? 8 : 4, view.step)
  const people: Array<{
    name: string
    role: string
    age: number
    whereabouts: string
    detail: string
  }> = (view.item ? [view.ally, view.rival] : tideCast).map((person) => {
    const chosen = view.item && view.ally === person
    const place =
      chosen && view.archive?.decision === "witness"
        ? (view.witnessWatch?.place ?? "Witness chambers")
        : chosen && save.moves[6] === "solo"
          ? "On the home ferry"
          : tidePlaces[person.route[watch]]
    const bond = chosen ? view.tie : save.moves[2] === "defy" ? "Witness" : "Acquaintance"
    return {
      name: person.name,
      role: person.role,
      age: person.age,
      whereabouts: `${place} · ${bond}`,
      detail:
        chosen && note?.returnLetter
          ? note.returnLetter.news
          : chosen && view.witnessWatch?.decision
            ? view.journal[12]
            : chosen && watch >= 7
              ? view.journal[6]
              : chosen && watch >= 3
                ? view.journal[2]
                : watch < 4
                  ? person.aim
                  : person === tideCast[0]
                    ? "Keep the channel open through the fog."
                    : "Chart the drowned passages under the city.",
    }
  })
  if (view.second) {
    people.push({
      name: keeper.name,
      role: keeper.role,
      age: keeper.age,
      detail: keeper.aim,
      whereabouts: view.broken ? "Retired inland" : tidePlaces[keeper.route[watch - 5]],
    })
  }
  return {
    chapters,
    people,
    places,
    goal,
    market: finch?.homecoming ? undefined : market,
    atCourt: view.complete,
    outcomes: chapters
      .filter((chapter) => chapter.complete)
      .map((chapter) => chapter.entries.at(-1)!.text),
  }
}

export type VoyageJournal = ReturnType<typeof voyageJournal>
