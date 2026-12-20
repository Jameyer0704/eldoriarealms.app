import type { z } from "zod"
import type { radialActionSchema } from "@/lib/game/explore/schema"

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
  const label = LABELS[verb]
  return label.length <= 12 ? label : label.slice(0, 12)
}

export function radialActionIconSrc(verb: RadialActionVerb): string {
  return `/images/eldoria/cartoon/explore/icons/icon-action-${ICON_FILE[verb]}.webp`
}

export function radialActionsForHotspot(
  actions: RadialActionVerb[],
  options?: { maxVisible?: number },
): RadialActionVerb[] {
  const max = options?.maxVisible ?? 6
  return actions.slice(0, max)
}