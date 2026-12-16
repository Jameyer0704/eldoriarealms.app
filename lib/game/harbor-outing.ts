import { requestedStop, stops } from "./world-view"

export const outings = ["tavern", "quay", "tower", "garden", "story", "talk", "duel", "spark", "guard", "dance", "vow", "voyage"] as const
export type OutingAction = typeof outings[number]
export type Outing = {
  revision: number
  at: "story" | "tavern" | "quay" | "tower" | "garden"
  met: boolean
  danced: boolean
  date?: "vow" | "voyage"
  trial?: {
    foe: number
    light: number
    die: number
    last: "duel" | "spark" | "guard"
  }
}
export const tavern = stops.tavern
export const ward = "The Undertow"
export const charm = "Starling charm"

export function readOuting(input: unknown): Outing | undefined {
  if (!input || typeof input !== "object") return
  const { revision, at, met, danced, date, trial } = input as Outing
  if (!Number.isSafeInteger(revision) || revision < 1 ||
    !["story", "tavern", "quay", "tower", "garden"].includes(at) ||
    typeof met !== "boolean" || typeof danced !== "boolean") return
  const next: Outing = { revision, at, met, danced }
  if (danced && (date === "vow" || date === "voyage")) next.date = date
  if (trial) {
    const { foe, light, die, last } = trial
    if (![foe, light, die].every(Number.isInteger) ||
        foe < 0 || foe > 8 || light < 0 || light > 5 ||
        die < 0 || die > 20 || !["duel","spark","guard"].includes(last)) return
    next.trial = { foe, light, die, last }
  }
  return next
}

export const activeTrial = (outing?: Outing) =>
  !!(outing?.at === "tavern" && outing.trial?.foe && outing.trial.light)

export function outingCode(action: OutingAction, outing?: Outing) {
  return "@" + (outing?.revision ?? 0).toString(36) + ":" + action
}

export function parseOutingAction(value: string) {
  const match = /^@([0-9a-z]+):([a-z]+)$/.exec(value)
  if (!match) return
  const action = outings.find(id => id === match[2])
  if (action) return { revision: parseInt(match[1],36), action }
}

export function takeOuting(current: Outing | undefined, code: string, romance: boolean, roll: () => number) {
  const parsed = parseOutingAction(code)
  if (!parsed || parsed.revision !== (current?.revision ?? 0)) return
  const next: Outing = current ? { ...current } : { revision: 0, at: "story", met: false, danced: false }
  next.revision++
  const { action } = parsed
  if (action === "story" || action === "tavern" || action === "quay" || action === "tower" || action === "garden") {
    if (action === next.at) return
    next.at = action
    if (action !== "tavern" && next.trial?.foe) delete next.trial
  } else if (action === "vow" || action === "voyage") {
    if (!romance || next.at !== "garden" || !next.danced || next.date) return
    next.date = action
  } else if (action === "dance") {
    if (!romance || next.at !== "garden" || next.danced) return
    next.danced = true
  } else {
    if (next.at !== "tavern") return
    if (action === "talk") {
      if (next.met || activeTrial(next)) return
      next.met = true
    } else if (action === "duel") {
      if (activeTrial(next) || next.trial?.foe === 0) return
      next.trial = { foe: 8, light: 5, die: 0, last: "duel" }
    } else {
      if (!activeTrial(next) || !next.trial) return
      const die = roll()
      if (!Number.isInteger(die) || die < 1 || die > 20) return
      const power = action === "guard" ? (die >= 14 ? 2 : 1) : die >= 16 ? 5 : die >= 7 ? 3 : 0
      const foe = Math.max(0, next.trial.foe - power)
      const loss = !foe ? 0 : action === "guard" ? (die < 8 ? 1 : 0) : die < 7 ? 2 : 1
      next.trial = { foe, die, last: action, light: Math.max(0, next.trial.light - loss) }
    }
  }
  return next
}

export function outingInstruction(text: string, current: Outing | undefined, romance: boolean): OutingAction | undefined {
  const command = text.trim().toLowerCase().replace(/[.!]+$/, "")
  const place = requestedStop(text)
  if (place === "garden" || place === "quay" || place === "tavern" || place === "tower") return place
  if (/^(?:go |get )?(?:back|return|resume|leave|exit)(?: to (?:the )?(?:story|quest|map))?$/.test(command)) return "story"
  if (current?.at === "garden" && romance && /^(i )?(ask for a dance|dance)( with .+)?$/.test(command)) return "dance"
  if (current?.at !== "tavern") return
  if (/^(?:i )?(?:talk|speak) (?:with|to) (?:the )?(?:keeper|bartender|innkeeper|miri)$/.test(command)) return "talk"
  if (/^(?:i )?(fight|challenge|start)(?: the)? (?:boss|undertow|trial)$/.test(command)) return "duel"
  if (/^(?:i )?(attack|cast spark|spark|strike)(?: the (?:boss|undertow))?$/.test(command)) return "spark"
  if (/^(?:i )?(guard|block|defend|ward)$/.test(command)) return "guard"
}
