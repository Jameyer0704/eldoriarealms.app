import type { z } from "zod"
import type { ExploreHotspot, radialActionSchema } from "@/lib/game/explore/schema"
import { commandText } from "@/lib/game/action-commands"

export type RadialActionVerb = z.infer<typeof radialActionSchema>

const LABELS: Record<RadialActionVerb, string> = {
  talk: "Talk",
  flirt: "Flirt",
  give_gift: "Give gift",
  inspect: "Inspect",
  pick_up: "Pick up",
  open: "Open",
  attack: "Attack",
  buy: "Buy",
  steal: "Steal",
  use_item: "Use item",
  cast: "Cast",
  go_through: "Go through",
  pick_lock: "Pick lock",
}

const ICON_FILE: Record<RadialActionVerb, string> = {
  talk: "talk",
  flirt: "flirt",
  give_gift: "gift",
  inspect: "inspect",
  pick_up: "pick-up",
  open: "open",
  attack: "attack",
  buy: "buy",
  steal: "steal",
  use_item: "use-item",
  cast: "cast",
  go_through: "go-through",
  pick_lock: "pick-lock",
}

export function radialActionLabel(verb: RadialActionVerb): string {
  return LABELS[verb]
}

export function radialActionIconSrc(verb: RadialActionVerb): string {
  return `/images/eldoria/cartoon/explore/icons/icon-action-${ICON_FILE[verb]}.webp`
}

export function radialActionsForHotspot(
  actions: RadialActionVerb[],
  options?: { maxVisible?: number },
): RadialActionVerb[] {
  const max = options?.maxVisible ?? actions.length
  return actions.slice(0, max)
}

const aliases: Partial<Record<RadialActionVerb, string[]>> = {
  go_through: ["set out for"],
  talk: ["talk to", "speak to", "speak with"],
  flirt: ["flirt with"],
  give_gift: ["give gift to", "give a gift to", "offer a gift to"],
  inspect: ["look at", "examine"],
  pick_up: ["take"],
  buy: ["browse", "shop at"],
  steal: ["steal from", "try to steal from"],
  use_item: ["use item on", "use an item on"],
  cast: ["cast at", "cast a spell at"],
  pick_lock: ["pick lock on", "pick the lock on", "try to pick the lock on"],
}

const phrases = (Object.keys(LABELS) as RadialActionVerb[]).flatMap(verb =>
  [commandText(LABELS[verb]), ...aliases[verb] ?? []].map(phrase => ({ verb, phrase })),
).sort((a, b) => b.phrase.length - a.phrase.length)

type HotspotCommand = { hotspot: ExploreHotspot; verb?: RadialActionVerb } | { error: string }

/** Only search the currently rendered targets, including for short names and menu shortcuts. */
export function matchHotspotCommand(
  text: string,
  visible: ExploreHotspot[],
  selected?: ExploreHotspot | null,
): HotspotCommand | undefined {
  const command = commandText(text)
  const action = phrases.find(({ phrase }) => command === phrase || command.startsWith(phrase + " "))
  const menu = /^(?:actions(?: for)?|walk to|menu(?: for)?) /.exec(command)
  const name = command.slice(action?.phrase.length ?? menu?.[0].length ?? 0).trim()
  const number = (action || menu || name.startsWith("#")) && /^#?(\d+)$/.exec(name)
  let matches: ExploreHotspot[]
  if (!name && action) {
    matches = visible.filter(h => h.id === selected?.id)
  } else if (number) {
    matches = visible.filter((_, i) => i + 1 === Number(number[1]))
  } else {
    const target = name.replace(/^the /, "")
    matches = visible.filter(h => [h.label, h.id, h.refId].some(label =>
      label && commandText(label).replace(/^the /, "") === target,
    ))
    if (!matches.length && (action || menu)) {
      matches = visible.filter(h => h.type === "npc" && commandText(h.label).split(" ")[0] === target)
    }
  }
  if (matches.length > 1) return { error: "More than one match. Use the full name or a marker number." }
  const hotspot = matches[0]
  if (!hotspot) return number ? { error: "Choose a marker number shown in this scene." } : undefined
  if (!action) return { hotspot }
  if (!hotspot.actions.includes(action.verb)) {
    return { error: hotspot.label + " offers " + hotspot.actions.map(radialActionLabel).join(", ") + "." }
  }
  return { hotspot, verb: action.verb }
}
