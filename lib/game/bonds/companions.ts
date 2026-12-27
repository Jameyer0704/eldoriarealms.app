import { applyBondEvent } from "./apply-bond-event"
import type { BondMeters, RomanceStage } from "./types"
import { castLeadById } from "@/lib/world/cast/leads"
import { resolveCastNpcId } from "@/lib/world/cast/content-ids"

export const SLICE_ROMANCE_COMPANION_ID = "kael_rivervale"

export type RomanceCompanionProfile = {
  id: string
  mapNpcId: string
  name: string
  age: number
  adult: true
  romanceable: true
  personality: string
  backstory: string
  giftTaste: {
    loved: string[]
    liked: string[]
    disliked: string[]
    hated: string[]
  }
}

export type CompanionTalkInput = {
  npcId: string
  meters: BondMeters
  stage: RomanceStage
  day: number
  giftsReceived: string[]
  affinityFromGifts: number
  lastGiftDay?: number
}

const COMPANION_MAP_IDS: Record<string, string> = {
  kael_rivervale: "kael-thornmantle",
  isyra_veil: "isyra-vale",
  tomas_briar: "tomas-briar",
  sera_llerivalen: "seraphine-dumont",
}

const COMPANION_IDS = [
  "kael_rivervale",
  "isyra_veil",
  "tomas_briar",
  "sera_llerivalen",
] as const

function profileFromLead(id: (typeof COMPANION_IDS)[number]): RomanceCompanionProfile {
  const lead = castLeadById(id)
  if (!lead) throw new Error(`missing_romance_lead:${id}`)
  if (lead.age < 18) throw new Error(`romance_companion_underage:${id}`)
  return {
    id: lead.id,
    mapNpcId: COMPANION_MAP_IDS[id] ?? lead.id.replace(/_/g, "-"),
    name: lead.name,
    age: lead.age,
    adult: true,
    romanceable: true,
    personality: lead.personality,
    backstory: `${lead.name} is ${lead.age}, an adult ${lead.role.toLowerCase()} from ${lead.region}. ${lead.want}.`,
    giftTaste: {
      loved: [...lead.giftTaste.loved],
      liked: [...lead.giftTaste.liked],
      disliked: [...lead.giftTaste.disliked],
      hated: [...lead.giftTaste.hated],
    },
  }
}

const COMPANIONS: RomanceCompanionProfile[] = COMPANION_IDS.map(profileFromLead)

export function listRomanceCompanions(): RomanceCompanionProfile[] {
  return COMPANIONS.map((row) => ({
    ...row,
    giftTaste: {
      loved: [...row.giftTaste.loved],
      liked: [...row.giftTaste.liked],
      disliked: [...row.giftTaste.disliked],
      hated: [...row.giftTaste.hated],
    },
  }))
}

export function romanceCompanionById(id: string): RomanceCompanionProfile | undefined {
  const key = id.trim().toLowerCase().replace(/-/g, "_")
  const castId = resolveCastNpcId(id)
  return COMPANIONS.find(
    (row) =>
      row.id === key ||
      row.id === castId ||
      row.mapNpcId.replace(/-/g, "_") === key ||
      row.mapNpcId === id ||
      row.id === id,
  )
}

export function assertRomanceCompanionAdult(profile: RomanceCompanionProfile): void {
  if (!profile.adult || profile.age < 18) {
    throw new Error(`romance_companion_underage:${profile.id}`)
  }
}

/** Talk is a kindness beat: affinity rises unless the bond engine ignores the event. */
export function applyCompanionTalk(input: CompanionTalkInput) {
  const profile = romanceCompanionById(input.npcId)
  if (profile) assertRomanceCompanionAdult(profile)
  return applyBondEvent({
    npcId: profile?.id ?? input.npcId,
    kind: "kindness",
    meters: input.meters,
    stage: input.stage,
    romanceable: profile?.romanceable ?? false,
    day: input.day,
    lastGiftDay: input.lastGiftDay,
    giftsReceived: input.giftsReceived,
    affinityFromGifts: input.affinityFromGifts,
  })
}
