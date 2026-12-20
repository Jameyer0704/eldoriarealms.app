import { fictionLimitViolation, FICTION_SKIP_NARRATION } from "@/lib/ai/fiction-limits"

import type { NarrationContentContext } from "./narration-content-resolve"
import { createVisibleNarrationFilter } from "./visible-stream"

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
// Inspect the complete response before exposing any prefix. A token boundary
// can split a prohibited phrase, and a later tag can change the scene.
export function releaseNarration(
  modelText: string,
  playerText: string,
  context: Pick<NarrationContentContext, "contentMode" | "romanceHeat">,
  onDelta?: (text: string) => void,
): string {
  const mature = context.contentMode === "mature"
  const explicit = mature && context.romanceHeat === "explicit"
  const closedDoor =
    !mature || context.romanceHeat === "closed-door" || context.romanceHeat === "slow-burn"
  const guard = guardMatureTurn({ playerText, modelText, tier: context.contentMode })
  // These are high-confidence output checks, not a classifier. Preserve
  // ordinary romance, medical language and non-graphic combat.
  const prose = modelText
    .normalize("NFKC")
    .replace(/[*_~\x60]/g, "")
    .replace(/\s+/g, " ")
  let safe = modelText
  if (!guard.ok || fictionLimitViolation(prose)) {
    safe = FICTION_SKIP_NARRATION
  } else if (
    (!explicit &&
      /\b(?:explicit sexual acts?|graphic sex|sexual intercourse|oral sex|penetrat(?:es?|ing|ed) (?:her|him|you) sexually)\b/i.test(
        prose,
      )) ||
    (closedDoor &&
      /\b(?:fully (?:nude|naked)|strip(?:s|ped)? naked|having sex|have sex|has sex)\b/i.test(prose)) ||
    (!mature && /\b(?:exposed entrails|spilling entrails|graphic dismemberment)\b/i.test(prose))
  ) {
    safe = "The scene fades to black. What do you do next?"
  }
  if (onDelta) {
    const visible = createVisibleNarrationFilter()
    const shown = visible.push(safe) + visible.flush()
    if (shown) onDelta(shown)
  }
  return safe
}
