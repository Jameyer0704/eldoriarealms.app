import type { RomanceStage } from "./types"

const ORDER: RomanceStage[] = [
  "stranger",
  "acquaintance",
  "friend",
  "spark",
  "confidant",
  "beloved",
]

export function stageIndex(stage: RomanceStage): number {
  const i = ORDER.indexOf(stage)
  return i < 0 ? 0 : i
}

function nextStage(current: RomanceStage): RomanceStage | null {
  const i = stageIndex(current)
  if (i >= ORDER.length - 1) return null
  return ORDER[i + 1]
}

function prevStage(current: RomanceStage): RomanceStage | null {
  const i = stageIndex(current)
  if (i <= 0) return null
  return ORDER[i - 1]
}

export interface StageGateContext {
  affection: number
  trust: number
  tension: number
  metTurns: number
  romanceable: boolean
  romanceDeclined?: boolean
  secretShared?: boolean
  confessionAccepted?: boolean
  /** Events this turn that block advancement */
  blockedThisTurn?: boolean
}

function gatesHold(stage: RomanceStage, ctx: StageGateContext): boolean {
  if (ctx.romanceDeclined) return false
  switch (stage) {
    case "stranger":
      return true
    case "acquaintance":
      return ctx.affection >= 1 && ctx.metTurns >= 2
    case "friend":
      return ctx.affection >= 3 && ctx.trust >= 2
    case "spark":
      return ctx.affection >= 5 && ctx.trust >= 3 && ctx.tension <= 3
    case "confidant":
      return ctx.affection >= 6 && ctx.trust >= 5 && Boolean(ctx.secretShared)
    case "beloved":
      return ctx.affection >= 8 && ctx.trust >= 5 && ctx.tension < 3 && Boolean(ctx.confessionAccepted)
    default:
      return false
  }
}

function trustFloorForStage(stage: RomanceStage): number {
  switch (stage) {
    case "friend":
      return 2
    case "spark":
      return 3
    case "confidant":
      return 5
    case "beloved":
      return 5
    default:
      return 0
  }
}

export function nextRomanceStage(
  current: RomanceStage,
  ctx: StageGateContext,
): RomanceStage {
  if (ctx.romanceDeclined) return "friend"

  const maxStage = ctx.romanceable ? "beloved" : "friend"
  let stage = current

  const floor = trustFloorForStage(stage)
  if (ctx.trust < floor - 2) {
    const fallen = prevStage(stage)
    if (fallen && stageIndex(fallen) >= stageIndex("acquaintance")) {
      stage = fallen
    }
  }

  if (ctx.blockedThisTurn) return stage

  const cap = stageIndex(maxStage)
  if (stageIndex(stage) >= cap) return stage

  const candidate = nextStage(stage)
  if (!candidate || stageIndex(candidate) > cap) return stage

  if (gatesHold(candidate, ctx)) {
    return candidate
  }
  return stage
}

export function qualifiesConfession(ctx: {
  affection: number
  trust: number
  tension: number
  romanceable: boolean
}): boolean {
  return (
    ctx.romanceable &&
    ctx.affection >= 8 &&
    ctx.trust >= 5 &&
    ctx.tension < 3
  )
}