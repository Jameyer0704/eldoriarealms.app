import { choiceIndex, commandText } from "./action-commands"
import { harborDate } from "./harbor-date"
import { activeTrial, outingInstruction, type OutingAction } from "./harbor-outing"
import { placeLabel } from "./place-label"
import { seals, type Seal } from "./salt-archive"
import { tideView, type TideOption, type TideSave } from "./tideglass"

const phrases: Partial<Record<TideOption["id"], readonly string[]>> = {
  ferry: ["cast off with ysra venn", "sail with ysra", "give the register to ysra"],
  writ: [
    "give the book to orren",
    "give the book to orren vale",
    "give orren the book",
    "give the register to orren",
  ],
  align: ["align the lens", "align the observatory lens"],
  dance: ["ask for a dance", "accept the dance"],
  pact: ["swear a pact", "make a witness pact"],
  hide: ["hide the proof", "hide the evidence"],
  publish: ["post the signature", "publish the minister's signature"],
  restore: ["sign the petition"],
  bell: ["follow the bell"],
}

const normalize = (text: string) =>
  text.trim().toLowerCase().replaceAll("’", "'").replace(/\s+/g, " ")

// A preview only. Match the whole instruction against the choices on this
// page. A mention, question or second instruction must never select a move.
export function suggestedMove(text: string, save: TideSave, only?: string): TideOption | undefined {
  if (save.outing && save.outing.at !== "story") return
  const command = normalize(text)
    .replace(/^(?:please |i want to |i would like to |i'd like to |i'll |i |let's |we )/, "")
    .replace(/[.!]+$/, "")
    .trim()
  if (!command) return
  const { choices: all, ally, step } = tideView(save)
  const choices = only ? all.filter(option => option.id === only) : all
  if (step !== 9) {
    const index = choiceIndex(text, choices.map(option => option.label))
    if (index >= 0) return choices[index]
  }
  return choices.find(({ id, label }) => {
    if (command === normalize(label) || phrases[id]?.includes(command)) return true
    if (id !== "dance" && id !== "pact") return false
    return [ally.name, ally.name.split(" ")[0]].some((name) => {
      const who = normalize(name)
      return id === "dance"
        ? command === `ask ${who} for a dance` || command === `dance with ${who}`
        : command === `swear a pact with ${who}` || command === `swear a witness pact with ${who}`
    })
  })
}

export const harborDestinations = ["Tide Observatory", "Moon Garden", "Harbor Docks"]
export type HarborVisit = "ysra" | "orren" | "mara" | "travel"

export function harborVisit(text: string, save: TideSave): HarborVisit | undefined {
  if (save.outing && save.outing.at !== "story") return
  const { step, ally } = tideView(save)
  const command = commandText(text)
  const destination = harborDestinations[step]
  if (destination && command === "travel to " + commandText(destination)) return "travel"
  const name = /^(?:talk|speak) (?:with|to) (.+)$/.exec(command)?.[1]
  const person = name === "ysra" || name === "ysra venn" ? "ysra"
    : name === "orren" || name === "orren vale" ? "orren" : name === "mara" ? "mara" : undefined
  if (person && ((step === 0 && person !== "mara") || (step === 1 && person === "orren") ||
      (step === 2 && ally.name.toLowerCase().startsWith(person)) ||
      ((step === 3 || step === 4) && person === "mara"))) return person
}

export function outingCommand(text: string, save: TideSave): OutingAction | undefined {
  const command = commandText(text)
  const trip = save.outing
  const { ally, place, step } = tideView(save)
  const romance = save.moves[2] === "dance"
  if (step === 3 && romance && (!trip || trip.at === "story") && !trip?.date &&
      command === "meet " + commandText(ally.name) + " for a second dance in moon garden") return "garden"
  if (trip && trip.at !== "story" && command === "back to " + commandText(placeLabel(place))) return "story"
  if (command === "visit the bar, the lantern and lark" || command === "visit the bar") return "tavern"
  if (trip?.at === "garden" && romance) {
    if (!trip.danced && command === "take the offered hand") return "dance"
    const date = harborDate(ally.name)
    if (trip.danced && !trip.date && date) {
      const ids = ["vow", "voyage"] as const
      const index = choiceIndex(text, ids.map(id => date.choices[id].label))
      if (index >= 0) return ids[index]
    }
  }
  if (trip?.at === "tavern") {
    if (activeTrial(trip) && command === "raise a ward") return "guard"
    if (trip.trial?.light === 0 && command === "relight the lantern") return "duel"
    if (trip.trial?.foe === 0 && command === "follow the starling to moon garden") return "garden"
  }
  const action = outingInstruction(command, trip, romance)
  if (activeTrial(trip) && action !== "spark" && action !== "guard" && action !== "story") return
  return action
}

export function toggleSeal(order: string, mark: Seal): string {
  return order.includes(mark) ? order.replace(mark, "") : order + mark
}

/** Setting a seal is reversible. Only a separate press commits the current order. */
export function archiveCommand(text: string, order: string) {
  const command = commandText(text)
  if (command === "undo" && order) return { order: order.slice(0, -1) }
  if (command === "press the seals" && order.length === 3) return { press: order }
  const mark = (Object.keys(seals) as Seal[]).find(id => command.replace(/ seal$/, "") === commandText(seals[id]))
  if (mark) return { order: toggleSeal(order, mark) }
}
