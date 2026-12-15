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
export function suggestedMove(text: string, save: TideSave): TideOption | undefined {
  if (save.outing && save.outing.at !== "story") return
  const command = normalize(text)
    .replace(/^(?:please |i want to |i would like to |i'd like to |i'll |i |let's |we )/, "")
    .replace(/[.!]+$/, "")
    .trim()
  if (!command) return
  const { choices, ally } = tideView(save)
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
