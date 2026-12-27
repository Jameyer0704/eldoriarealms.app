import { resolveEffectiveContentMode } from "@/lib/ai/content-mode"
import { legalGateExplicitEnabled } from "@/lib/mature/explicit-gate"
import { castLeadById } from "@/lib/world/cast/leads"
import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { applyBondEvent } from "./apply-bond-event"
import {
  assertRomanceCompanionAdult,
  romanceCompanionById,
  type RomanceCompanionProfile,
} from "./companions"
import type { BondMeters, NpcEventKind, RomanceStage } from "./types"

export const COMPANION_MILESTONE_IDS = [
  "first_talk",
  "acquaintance",
  "friend",
  "spark",
  "confidant",
  "beloved",
] as const

export type CompanionMilestoneId = (typeof COMPANION_MILESTONE_IDS)[number]

export type CompanionGiftInput = {
  npcId: string
  itemId: string
  meters: BondMeters
  stage: RomanceStage
  day: number
  giftsReceived: string[]
  affinityFromGifts: number
  lastGiftDay?: number
}

export type CompanionJealousyRow = {
  npcId: string
  affinity: number
  trust: number
  tension: number
  stage: RomanceStage
}

export type CompanionMilestoneBeat = {
  milestoneId: string
  text: string
  mature: boolean
}

const JEALOUSY_AFFINITY = 3

function giftKindFor(profile: RomanceCompanionProfile, itemId: string): NpcEventKind {
  if (profile.giftTaste.loved.includes(itemId)) return "gift_loved"
  if (profile.giftTaste.liked.includes(itemId)) return "gift_liked"
  if (profile.giftTaste.hated.includes(itemId)) return "gift_hated"
  if (profile.giftTaste.disliked.includes(itemId)) return "gift_disliked"
  return "gift_liked"
}

export function applyCompanionGift(input: CompanionGiftInput) {
  const profile = romanceCompanionById(input.npcId)
  if (!profile) {
    return {
      ...applyBondEvent({
        npcId: input.npcId,
        kind: "gift_liked",
        meters: input.meters,
        stage: input.stage,
        romanceable: false,
        day: input.day,
        lastGiftDay: input.lastGiftDay,
        giftsReceived: input.giftsReceived,
        giftItemId: input.itemId,
        affinityFromGifts: input.affinityFromGifts,
      }),
      kind: "gift_liked" as NpcEventKind,
    }
  }
  assertRomanceCompanionAdult(profile)
  const kind = giftKindFor(profile, input.itemId)
  return {
    ...applyBondEvent({
      npcId: profile.id,
      kind,
      meters: input.meters,
      stage: input.stage,
      romanceable: true,
      day: input.day,
      lastGiftDay: input.lastGiftDay,
      giftsReceived: input.giftsReceived,
      giftItemId: input.itemId,
      affinityFromGifts: input.affinityFromGifts,
    }),
    kind,
  }
}

export function applyCompanionJealousy(input: {
  focusNpcId: string
  companions: CompanionJealousyRow[]
}): CompanionJealousyRow[] {
  const focus = romanceCompanionById(input.focusNpcId)?.id ?? resolveCastNpcId(input.focusNpcId)
  return input.companions.map((row) => {
    const id = romanceCompanionById(row.npcId)?.id ?? resolveCastNpcId(row.npcId)
    if (id === focus || row.affinity < JEALOUSY_AFFINITY) return { ...row }
    const result = applyBondEvent({
      npcId: id,
      kind: "rival_attention",
      meters: { affinity: row.affinity, trust: row.trust, tension: row.tension },
      stage: row.stage,
      romanceable: true,
      day: 1,
      giftsReceived: [],
      affinityFromGifts: 0,
    })
    return {
      ...row,
      affinity: result.meters.affinity,
      trust: result.meters.trust,
      tension: result.meters.tension,
    }
  })
}

export function unlockCompanionMilestones(input: {
  npcId: string
  affinity: number
  trust: number
  tension: number
  metTurns: number
  stage: RomanceStage
  secretShared?: boolean
  confessionAccepted?: boolean
  alreadyUnlocked: string[]
}): string[] {
  const profile = romanceCompanionById(input.npcId)
  if (profile) assertRomanceCompanionAdult(profile)
  const unlocked = new Set(input.alreadyUnlocked)
  if (input.metTurns >= 1 || input.affinity >= 1) unlocked.add("first_talk")
  if (input.affinity >= 1 && input.metTurns >= 2) unlocked.add("acquaintance")
  if (input.affinity >= 3 && input.trust >= 2) unlocked.add("friend")
  if (input.affinity >= 5 && input.trust >= 3 && input.tension <= 3) unlocked.add("spark")
  if (input.affinity >= 6 && input.trust >= 5 && input.secretShared) unlocked.add("confidant")
  if (
    input.affinity >= 8 &&
    input.trust >= 5 &&
    input.tension < 3 &&
    input.confessionAccepted
  ) {
    unlocked.add("beloved")
  }
  return COMPANION_MILESTONE_IDS.filter((id) => unlocked.has(id))
}

function pg13Beat(milestoneId: string, name: string): string {
  switch (milestoneId) {
    case "first_talk":
      return `${name} meets your eyes and lets the first real conversation begin.`
    case "acquaintance":
      return `${name} remembers your name, and the river noise falls back a step.`
    case "friend":
      return `${name} trusts you with a small truth and waits to see if you keep it.`
    case "spark":
      return `${name} stands close enough that the almost-kiss hangs in the lantern light.`
    case "confidant":
      return `${name} shares the secret they have been carrying, voice low and steady.`
    case "beloved":
      return `${name} kisses you once, warm and certain, and the scene fades before the night goes further.`
    default:
      return `${name} waits with you, unhurried.`
  }
}

export function companionMilestoneBeat(input: {
  npcId: string
  milestoneId: string
  sessionContentMode?: string | null
  isAdult?: boolean
}): CompanionMilestoneBeat {
  const profile = romanceCompanionById(input.npcId)
  if (profile) assertRomanceCompanionAdult(profile)
  const name = profile?.name ?? input.npcId
  const mode = resolveEffectiveContentMode({
    sessionContentMode: input.sessionContentMode,
    isAdult: input.isAdult === true,
  })
  const matureAllowed =
    mode === "mature" &&
    (input.milestoneId === "confidant" || input.milestoneId === "beloved")
  if (!matureAllowed) {
    return {
      milestoneId: input.milestoneId,
      text: pg13Beat(input.milestoneId, name),
      mature: false,
    }
  }
  const lead = castLeadById(profile?.id ?? resolveCastNpcId(input.npcId))
  const matureText = legalGateExplicitEnabled()
    ? lead?.romanceArc.matureBeats.explicit
    : lead?.romanceArc.matureBeats.steamy
  return {
    milestoneId: input.milestoneId,
    text: matureText ?? pg13Beat(input.milestoneId, name),
    mature: true,
  }
}

type MemoryRow = {
  id?: string
  name?: string
  following?: boolean
  recruited?: boolean
  romanceable?: boolean
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null
}

function rowsOf(memory: Record<string, unknown>, key: "npcs" | "companions"): MemoryRow[] {
  const raw = memory[key]
  return Array.isArray(raw) ? (raw as MemoryRow[]) : []
}

function rowMatches(row: MemoryRow, npcId: string): boolean {
  const id = String(row.id ?? "")
  if (!id) return false
  const profile = romanceCompanionById(npcId)
  const rowProfile = romanceCompanionById(id)
  return (
    id === npcId ||
    resolveCastNpcId(id) === resolveCastNpcId(npcId) ||
    Boolean(profile && rowProfile && profile.id === rowProfile.id)
  )
}

export function companionIsFollowing(memory: unknown, npcId: string): boolean {
  const root = asRecord(memory)
  if (!root) return false
  for (const key of ["companions", "npcs"] as const) {
    for (const row of rowsOf(root, key)) {
      if (rowMatches(row, npcId) && row.following === true) return true
    }
  }
  return false
}

export function setCompanionFollow(memory: unknown, npcId: string, following: boolean): void {
  const root = asRecord(memory)
  if (!root) return
  const profile = romanceCompanionById(npcId)
  if (profile) assertRomanceCompanionAdult(profile)
  let wrote = false
  for (const key of ["companions", "npcs"] as const) {
    for (const row of rowsOf(root, key)) {
      if (!rowMatches(row, npcId)) continue
      row.following = following
      if (following) row.recruited = true
      wrote = true
    }
  }
  if (wrote || !profile) return
  const companions = rowsOf(root, "companions")
  companions.push({
    id: profile.id,
    name: profile.name,
    following,
    recruited: following,
    romanceable: true,
  })
  root.companions = companions
}
