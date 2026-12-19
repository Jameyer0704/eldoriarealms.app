import { fictionLimitViolation, FICTION_SKIP_NARRATION } from "@/lib/ai/fiction-limits"

export function guardMatureTurn(input: {
  playerText: string
  modelText: string
  tier: "mature" | "standard"
}): { ok: true } | { ok: false; reason: ReturnType<typeof fictionLimitViolation>; skip: string } {
  const combined = `${input.playerText}\n${input.modelText}`
  const hit = fictionLimitViolation(combined)
  if (hit) {
    return { ok: false, reason: hit, skip: FICTION_SKIP_NARRATION }
  }
  return { ok: true }
}