import { applyBondEvent } from "./apply-bond-event"
import type { BondMeters, RomanceStage } from "./types"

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

const KAEL: RomanceCompanionProfile = {
  id: "kael_rivervale",
  mapNpcId: "kael-thornmantle",
  name: "Kael Thornmantle",
  age: 27,
  adult: true,
  romanceable: true,
  personality: "Low-voiced, amused, watchful, and fiercely loyal to Gran Hesk.",
  backstory:
    "Kael runs quiet cargo on the Rivervale river to keep the Tarnished Flagon out of Crown hands. He is 27, an adult, and keeps his debts closer than his smile.",
  giftTaste: {
    loved: ["i_rv_cider_locket", "i_rv_spiced_draught"],
    liked: ["i_harbor_lantern", "i_honey_cakes"],
    disliked: ["i_court_perfume"],
    hated: ["i_forged_seal_rubbing"],
  },
}

const COMPANIONS: RomanceCompanionProfile[] = [KAEL]

export function listRomanceCompanions(): RomanceCompanionProfile[] {
  return COMPANIONS.map((row) => ({ ...row, giftTaste: { ...row.giftTaste } }))
}

export function romanceCompanionById(id: string): RomanceCompanionProfile | undefined {
  const key = id.trim().toLowerCase().replace(/-/g, "_")
  return COMPANIONS.find(
    (row) => row.id === key || row.mapNpcId.replace(/-/g, "_") === key || row.id === id,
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
