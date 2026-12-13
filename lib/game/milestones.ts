import { buildAdventureJournal } from "@/lib/game/adventure-journal"
import { d20BannerModel } from "@/lib/game/dice-summary"
import { milestoneForScore, type StoryMemory } from "@/lib/game/story-memory"
import type { DiceRoll } from "@/lib/types"

export const MILESTONE_IDS = [
  "first-steps",
  "natural-20",
  "chronicler",
  "deep-legend",
  "heartbound",
  "world-wanderer",
  "devoted-reader",
  "flame-keeper",
] as const

export type MilestoneId = (typeof MILESTONE_IDS)[number]

export interface MilestoneInput {
  turnCount: number
  natural20: boolean
  bookmarkCount: number
  locationCount: number
  companionBond: boolean
  streakDays: number
}

export interface MilestoneStatus {
  id: MilestoneId
  title: string
  detail: string
  unlocked: boolean
}

const DEFINITIONS: Record<MilestoneId, { title: string; detail: string }> = {
  "first-steps": { title: "First Steps", detail: "You took a turn." },
  "natural-20": { title: "Natural 20", detail: "A d20 showed 20." },
  chronicler: { title: "Chronicler", detail: "Ten turns played." },
  "deep-legend": { title: "Deep Legend", detail: "Twenty-five turns played." },
  heartbound: { title: "Heartbound", detail: "A companion's bond warmed." },
  "world-wanderer": { title: "World Wanderer", detail: "Three places found." },
  "devoted-reader": { title: "Devoted Reader", detail: "Three pages saved." },
  "flame-keeper": { title: "Flame Keeper", detail: "Three days in a row." },
}

function finiteFloor(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.floor(value))
}

function floorInput(input: MilestoneInput): MilestoneInput {
  return {
    turnCount: finiteFloor(input.turnCount),
    natural20: input.natural20,
    bookmarkCount: finiteFloor(input.bookmarkCount),
    locationCount: finiteFloor(input.locationCount),
    companionBond: input.companionBond,
    streakDays: finiteFloor(input.streakDays),
  }
}

function isUnlocked(id: MilestoneId, input: MilestoneInput): boolean {
  switch (id) {
    case "first-steps":
      return input.turnCount >= 1
    case "natural-20":
      return input.natural20
    case "chronicler":
      return input.turnCount >= 10
    case "deep-legend":
      return input.turnCount >= 25
    case "heartbound":
      return input.companionBond
    case "world-wanderer":
      return input.locationCount >= 3
    case "devoted-reader":
      return input.bookmarkCount >= 3
    case "flame-keeper":
      return input.streakDays >= 3
    default:
      return false
  }
}

export function evaluateMilestones(input: MilestoneInput): MilestoneStatus[] {
  const n = floorInput(input)
  return MILESTONE_IDS.map((id) => ({
    id,
    title: DEFINITIONS[id].title,
    detail: DEFINITIONS[id].detail,
    unlocked: isUnlocked(id, n),
  }))
}

export function newlyUnlocked(previous: MilestoneStatus[], next: MilestoneStatus[]): MilestoneStatus[] {
  const prevById = new Map(previous.map((row) => [row.id, row.unlocked]))
  const out: MilestoneStatus[] = []
  for (const row of next) {
    if (!row.unlocked) continue
    if (prevById.get(row.id)) continue
    out.push(row)
  }
  return out
}

export function rollIsNatural20(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false
  const o = raw as Record<string, unknown>
  if (typeof o.dice !== "string" || !Array.isArray(o.results)) return false
  const results = o.results.filter((v): v is number => typeof v === "number" && Number.isFinite(v))
  const roll: DiceRoll = {
    dice: o.dice,
    results,
    total: typeof o.total === "number" ? o.total : 0,
    modifier: typeof o.modifier === "number" ? o.modifier : undefined,
    purpose: typeof o.purpose === "string" ? o.purpose : undefined,
    success: typeof o.success === "boolean" ? o.success : undefined,
    dc: typeof o.dc === "number" ? o.dc : undefined,
    advantage: o.advantage === true,
    disadvantage: o.disadvantage === true,
    dropped: Array.isArray(o.dropped) ? o.dropped.filter((v): v is number => typeof v === "number") : undefined,
  }
  try {
    return d20BannerModel(roll)?.natural === 20
  } catch {
    return false
  }
}

function companionBondFromMemory(memory: StoryMemory | null): boolean {
  if (!memory) return false
  return memory.companions.some((c) => milestoneForScore(c.affection) !== "none")
}

export function milestoneInputFromSession(input: {
  events: { event_type: string; dice_data?: unknown }[]
  memory: StoryMemory | null
  streakDays: number
}): MilestoneInput {
  const turnCount = input.events.reduce((n, e) => n + (e.event_type === "player_action" ? 1 : 0), 0)
  const natural20 = input.events.some(
    (e) => e.event_type === "dice_roll" && rollIsNatural20(e.dice_data),
  )
  return {
    turnCount,
    natural20,
    bookmarkCount: input.memory?.bookmarks?.length ?? 0,
    locationCount: buildAdventureJournal(input.memory).places.length,
    companionBond: companionBondFromMemory(input.memory),
    streakDays: finiteFloor(input.streakDays),
  }
}

export function milestoneInputFromCampaigns(input: {
  sessions: { memory: StoryMemory | null; playerActionCount: number; dice: unknown[] }[]
  streakDays: number
}): MilestoneInput {
  let turnCount = 0
  let natural20 = false
  let bookmarkCount = 0
  const placeKeys = new Set<string>()

  for (const session of input.sessions) {
    turnCount += finiteFloor(session.playerActionCount)
    if (session.dice.some(rollIsNatural20)) natural20 = true
    bookmarkCount += session.memory?.bookmarks?.length ?? 0
    for (const place of buildAdventureJournal(session.memory).places) {
      const key = place.name.trim().toLowerCase()
      if (key) placeKeys.add(key)
    }
  }

  const companionBond = input.sessions.some((s) => companionBondFromMemory(s.memory))

  return {
    turnCount,
    natural20,
    bookmarkCount,
    locationCount: placeKeys.size,
    companionBond,
    streakDays: finiteFloor(input.streakDays),
  }
}