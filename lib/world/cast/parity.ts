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