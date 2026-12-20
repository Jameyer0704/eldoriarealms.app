import type { CastGender, CastLeadProfile } from "@/lib/world/cast/types"

const EXPECTED_GENDER_COUNTS: Record<CastGender, number> = {
  woman: 11,
  man: 11,
  nonbinary: 3,
}

export function countLeadsByGender(leads: CastLeadProfile[]): Record<CastGender, number> {
  const counts: Record<CastGender, number> = { woman: 0, man: 0, nonbinary: 0 }
  for (const lead of leads) {
    counts[lead.gender] += 1
  }
  return counts
}

export function assertAudienceParity(leads: CastLeadProfile[]): string[] {
  const errors: string[] = []
  if (leads.length !== 25) {
    errors.push(`expected 25 romance leads, got ${leads.length}`)
  }
  const counts = countLeadsByGender(leads)
  for (const gender of Object.keys(EXPECTED_GENDER_COUNTS) as CastGender[]) {
    if (counts[gender] !== EXPECTED_GENDER_COUNTS[gender]) {
      errors.push(`expected ${EXPECTED_GENDER_COUNTS[gender]} ${gender} leads, got ${counts[gender]}`)
    }
  }
  const ids = new Set<string>()
  for (const lead of leads) {
    if (ids.has(lead.id)) errors.push(`duplicate lead id ${lead.id}`)
    ids.add(lead.id)
    if (lead.age < 21 || lead.age > 36) {
      errors.push(`${lead.id}: age ${lead.age} outside 21–36 roster band`)
    }
    if (!lead.romanceable) errors.push(`${lead.id}: must be romanceable`)
    if (lead.romanceArc.steps.length !== 5) {
      errors.push(`${lead.id}: expected 5 arc steps, got ${lead.romanceArc.steps.length}`)
    }
    if (lead.giftTaste.loved.length < 1 || lead.schedule.length < 1) {
      errors.push(`${lead.id}: missing gift taste or schedule`)
    }
  }
  return errors
}

export type CastDepthMetrics = {
  arcSteps: number
  scheduleEntries: number
  giftLists: number
  hasFlaw: boolean
  hasSecret: boolean
  hasMatureBeats: boolean
}

export function leadDepthMetrics(lead: CastLeadProfile): CastDepthMetrics {
  const gt = lead.giftTaste
  return {
    arcSteps: lead.romanceArc.steps.length,
    scheduleEntries: lead.schedule.length,
    giftLists:
      gt.loved.length + gt.liked.length + gt.disliked.length + gt.hated.length,
    hasFlaw: Boolean(lead.flaw?.trim()),
    hasSecret: Boolean(lead.secret?.trim()),
    hasMatureBeats: Boolean(
      lead.romanceArc.matureBeats.steamy && lead.romanceArc.matureBeats.explicit,
    ),
  }
}

function depthScore(m: CastDepthMetrics): number {
  return (
    m.arcSteps * 2 +
    m.scheduleEntries +
    Math.min(m.giftLists, 8) +
    (m.hasFlaw ? 1 : 0) +
    (m.hasSecret ? 1 : 0) +
    (m.hasMatureBeats ? 1 : 0)
  )
}

/** Women and men leads should carry the same structural depth (steps, schedule, gifts, beats). */
export function assertGenderDepthParity(leads: CastLeadProfile[]): string[] {
  const errors: string[] = []
  const women = leads.filter((l) => l.gender === "woman")
  const men = leads.filter((l) => l.gender === "man")
  if (!women.length || !men.length) {
    errors.push("missing woman or man leads for depth parity")
    return errors
  }
  const avg = (arr: CastLeadProfile[]) =>
    arr.reduce((sum, l) => sum + depthScore(leadDepthMetrics(l)), 0) / arr.length
  const womanAvg = avg(women)
  const manAvg = avg(men)
  const delta = Math.abs(womanAvg - manAvg)
  if (delta > 1.5) {
    errors.push(
      `woman vs man depth score diverged (avg ${womanAvg.toFixed(1)} vs ${manAvg.toFixed(1)})`,
    )
  }
  for (const gender of ["woman", "man"] as const) {
    const subset = leads.filter((l) => l.gender === gender)
    for (const lead of subset) {
      const m = leadDepthMetrics(lead)
      if (m.arcSteps !== 5) {
        errors.push(`${lead.id}: expected 5 arc steps for ${gender} depth parity`)
      }
      if (m.scheduleEntries < 1 || m.giftLists < 4) {
        errors.push(`${lead.id}: thin schedule/gift depth for ${gender} parity`)
      }
    }
  }
  return errors
}