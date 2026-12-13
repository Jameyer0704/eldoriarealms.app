import type { DiceRoll } from "@/lib/types"
import { d20BannerModel } from "@/lib/game/dice-summary"

export interface CampaignDiceRecentRoll {
  natural: number
  total: number
  label: string
}

export interface CampaignDiceStats {
  totalRolls: number
  averageD20: number | null
  nat20s: number
  nat1s: number
  highest: number | null
  recent: CampaignDiceRecentRoll[]
}

const EMPTY: CampaignDiceStats = {
  totalRolls: 0,
  averageD20: null,
  nat20s: 0,
  nat1s: 0,
  highest: null,
  recent: [],
}

function rollLabel(purpose: unknown): string {
  if (typeof purpose !== "string") return "d20"
  const collapsed = purpose.replace(/\s+/g, " ").trim().slice(0, 40)
  return collapsed.length > 0 ? collapsed : "d20"
}

function parseDiceRoll(raw: unknown): DiceRoll | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as Record<string, unknown>
  if (typeof o.dice !== "string" || !Array.isArray(o.results)) return null
  const results = o.results.filter((v): v is number => typeof v === "number" && Number.isFinite(v))
  return {
    dice: o.dice,
    results,
    total: typeof o.total === "number" ? o.total : 0,
    modifier: typeof o.modifier === "number" ? o.modifier : undefined,
    purpose: typeof o.purpose === "string" ? o.purpose : undefined,
    success: typeof o.success === "boolean" ? o.success : undefined,
    dc: typeof o.dc === "number" ? o.dc : undefined,
    advantage: o.advantage === true,
    disadvantage: o.disadvantage === true,
    dropped: Array.isArray(o.dropped)
      ? o.dropped.filter((v): v is number => typeof v === "number")
      : undefined,
  }
}

function acceptD20Row(row: unknown): CampaignDiceRecentRoll | null {
  if (!row || typeof row !== "object") return null
  const o = row as Record<string, unknown>
  const eventType = o.event_type ?? o.eventType
  if (eventType !== "dice_roll") return null
  const roll = parseDiceRoll(o.dice_data ?? o.diceData)
  if (!roll || roll.results.length === 0 || !Number.isFinite(roll.results[0])) return null
  try {
    const model = d20BannerModel(roll)
    if (!model) return null
    const natural = model.natural
    if (!Number.isInteger(natural) || natural < 1 || natural > 20) return null
    return {
      natural,
      total: model.total,
      label: rollLabel(roll.purpose),
    }
  } catch {
    return null
  }
}

export function computeCampaignDiceStats(messages: unknown): CampaignDiceStats {
  if (!Array.isArray(messages)) return { ...EMPTY, recent: [] }
  const accepted: CampaignDiceRecentRoll[] = []
  for (const row of messages) {
    const parsed = acceptD20Row(row)
    if (parsed) accepted.push(parsed)
  }
  if (accepted.length === 0) return { ...EMPTY, recent: [] }
  const totalRolls = accepted.length
  let sum = 0
  let nat20s = 0
  let nat1s = 0
  let highest: number | null = null
  for (const roll of accepted) {
    sum += roll.natural
    if (roll.natural === 20) nat20s += 1
    if (roll.natural === 1) nat1s += 1
    if (highest === null || roll.natural > highest) highest = roll.natural
  }
  const averageD20 = Math.round((sum / totalRolls) * 10) / 10
  const recent = accepted.slice(-12).reverse()
  return { totalRolls, averageD20, nat20s, nat1s, highest, recent }
}