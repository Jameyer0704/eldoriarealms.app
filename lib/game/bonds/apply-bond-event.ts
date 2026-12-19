import { clampBond } from "@/lib/game/relationship-arcs"
import type { ApplyBondEventInput, ApplyBondEventResult, NpcEventKind } from "./types"

const GIFT_KINDS = new Set<NpcEventKind>([
  "gift_loved",
  "gift_liked",
  "gift_disliked",
  "gift_hated",
])

const RAW: Record<NpcEventKind, { affinity: number; trust: number; tension: number }> = {
  kindness: { affinity: 1, trust: 0, tension: 0 },
  flirt: { affinity: 1, trust: 0, tension: 0 },
  shared_moment: { affinity: 1, trust: 1, tension: -1 },
  gift_loved: { affinity: 2, trust: 1, tension: 0 },
  gift_liked: { affinity: 1, trust: 0, tension: 0 },
  gift_disliked: { affinity: 0, trust: 0, tension: 1 },
  gift_hated: { affinity: -1, trust: -1, tension: 1 },
  promise_kept: { affinity: 1, trust: 2, tension: -1 },
  promise_broken: { affinity: -2, trust: -2, tension: 1 },
  helped_goal: { affinity: 1, trust: 1, tension: 0 },
  defended: { affinity: 1, trust: 1, tension: -1 },
  confided: { affinity: 1, trust: 1, tension: 0 },
  kept_secret: { affinity: 0, trust: 1, tension: 0 },
  lied: { affinity: -1, trust: -2, tension: 1 },
  betrayed: { affinity: -3, trust: -3, tension: 2 },
  ignored: { affinity: -1, trust: 0, tension: 1 },
  insulted: { affinity: -2, trust: -1, tension: 2 },
  boundary_crossed: { affinity: -1, trust: -2, tension: 2 },
  rival_attention: { affinity: 0, trust: 0, tension: 1 },
  apology: { affinity: 0, trust: 1, tension: -1 },
}

function normalizeKind(kind: string): NpcEventKind | null {
  const k = kind.trim().toLowerCase() as NpcEventKind
  return k in RAW ? k : null
}

function flirtTensionBonus(stage: ApplyBondEventInput["stage"]): number {
  const order = ["stranger", "acquaintance", "friend", "spark", "confidant", "beloved"]
  return order.indexOf(stage) < order.indexOf("spark") ? 1 : 0
}

function stageAtLeast(stage: RomanceStageComparable, min: RomanceStageComparable): boolean {
  const order = ["stranger", "acquaintance", "friend", "spark", "confidant", "beloved"]
  return order.indexOf(stage) >= order.indexOf(min)
}

type RomanceStageComparable = ApplyBondEventInput["stage"]

function clampMeterDelta(
  kind: NpcEventKind,
  axis: "affinity" | "trust" | "tension",
  previous: number,
  proposed: number,
): number {
  if (axis === "affinity") {
    const maxFall = kind === "betrayed" ? 3 : 1
    return clampBond(previous, proposed, 2, maxFall, 10, -3)
  }
  if (axis === "trust") {
    const heavy = kind === "promise_broken" || kind === "lied" || kind === "betrayed"
    return clampBond(previous, proposed, 2, heavy ? 2 : 1, 10)
  }
  return clampBond(previous, proposed, 2, 1, 5)
}

const GIFT_TRUST_FOR_HIGH_AFFINITY = 3

export function applyBondEvent(input: ApplyBondEventInput): ApplyBondEventResult {
  const base = {
    meters: { ...input.meters },
    applied: false,
    deltas: { affinity: 0, trust: 0, tension: 0 },
    giftsReceived: [...input.giftsReceived],
    affinityFromGifts: input.affinityFromGifts,
    lastGiftDay: input.lastGiftDay,
  }

  const kind = normalizeKind(String(input.kind))
  if (!kind) {
    return { ...base, ignoredReason: "unknown_kind" }
  }

  if (kind === "flirt" && !stageAtLeast(input.stage, "friend")) {
    return { ...base, ignoredReason: "flirt_unreceptive" }
  }

  if (GIFT_KINDS.has(kind)) {
    if (input.lastGiftDay === input.day) {
      return { ...base, ignoredReason: "gift_already_counted_today" }
    }
    if (
      kind === "gift_loved" ||
      kind === "gift_liked"
    ) {
      const prospectiveGiftAffinity =
        input.affinityFromGifts + (RAW[kind].affinity > 0 ? RAW[kind].affinity : 0)
      if (input.meters.trust < GIFT_TRUST_FOR_HIGH_AFFINITY && prospectiveGiftAffinity + input.meters.affinity > 6) {
        if (input.meters.affinity >= 6) {
          return { ...base, ignoredReason: "gift_affinity_cap" }
        }
      }
    }
  }

  const row = { ...RAW[kind] }
  if (kind === "flirt") {
    row.tension += flirtTensionBonus(input.stage)
  }

  let affinityDelta = row.affinity
  if (GIFT_KINDS.has(kind) && input.giftItemId && input.giftsReceived.includes(input.giftItemId)) {
    affinityDelta = Math.floor(affinityDelta / 2)
  }

  const prev = input.meters
  let nextAffinity = prev.affinity + affinityDelta
  const nextTrust = prev.trust + row.trust
  const nextTension = prev.tension + row.tension

  if (GIFT_KINDS.has(kind) && (kind === "gift_loved" || kind === "gift_liked")) {
    if (input.meters.trust < GIFT_TRUST_FOR_HIGH_AFFINITY && nextAffinity > 6) {
      nextAffinity = 6
    }
  }

  const affinity = clampMeterDelta(kind, "affinity", prev.affinity, nextAffinity)
  const trust = clampMeterDelta(kind, "trust", prev.trust, nextTrust)
  const tension = clampMeterDelta(kind, "tension", prev.tension, nextTension)

  let giftsReceived = [...input.giftsReceived]
  let affinityFromGifts = input.affinityFromGifts
  let lastGiftDay = input.lastGiftDay

  if (GIFT_KINDS.has(kind)) {
    lastGiftDay = input.day
    if (input.giftItemId && !giftsReceived.includes(input.giftItemId)) {
      giftsReceived = [...giftsReceived, input.giftItemId].slice(-24)
    }
    const appliedAffinity = affinity - prev.affinity
    if (appliedAffinity > 0) {
      affinityFromGifts = Math.min(10, affinityFromGifts + appliedAffinity)
    }
  }

  return {
    meters: { affinity, trust, tension },
    applied: true,
    deltas: {
      affinity: affinity - prev.affinity,
      trust: trust - prev.trust,
      tension: tension - prev.tension,
    },
    giftsReceived,
    affinityFromGifts,
    lastGiftDay,
  }
}