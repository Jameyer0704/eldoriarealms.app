import { fictionLimitViolation, FICTION_SKIP_NARRATION } from "@/lib/ai/fiction-limits"

import type { NarrationContentContext } from "./narration-content-resolve"
import { encodeNarrationMessage, playableNarration } from "@/lib/game/dm-choices"
import { recoverDmOutput } from "@/lib/game/dm-output"
import { parseDMResponse } from "@/lib/game/response-parser"
import { parseRollRequest } from "@/lib/game/roll-request"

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

function normalizeForScreening(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[*_~\x60]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function collectSurfaces(raw: string, fields: Set<string>): string {
  const recovered = recoverDmOutput(raw)
  const display = playableNarration(encodeNarrationMessage(recovered.narration, recovered.choices))
  fields.add(raw)
  fields.add(recovered.narration)
  fields.add(display.narration)
  for (const choice of new Set([...recovered.choices, ...display.choices])) {
    fields.add(choice)
    const clean = parseDMResponse(choice).narration
    fields.add(clean)
    fields.add(display.narration + "\n" + clean)
  }
  return display.narration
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
  // Screen raw tags as well as the decoded and parsed forms. A tag can
  // separate words that will be adjacent when the response is rendered.
  const fields = new Set<string>()
  const shown = collectSurfaces(modelText, fields)
  if (playerText.startsWith("[DICE ROLL RESULT]")) {
    // processPlayerAction can remove a repeated roll before persistence.
    // Check both versions without changing which rolls the engine accepts.
    const withoutEcho = modelText
      .split("\n")
      .filter((line) => {
        const echo = parseRollRequest(line)
        return !echo || !playerText.startsWith("[DICE ROLL RESULT] " + echo.purpose + ":")
      })
      .join("\n")
    if (withoutEcho !== modelText) collectSurfaces(withoutEcho, fields)
  }

  const action = normalizeForScreening(playerText)
  let safe = modelText
  for (const field of fields) {
    const prose = normalizeForScreening(field)
    if (
      !guardMatureTurn({ playerText, modelText: field, tier: context.contentMode }).ok ||
      fictionLimitViolation(action + "\n" + prose) ||
      fictionLimitViolation(prose)
    ) {
      safe = FICTION_SKIP_NARRATION
      break
    }
    if (
      (!explicit &&
        /\b(?:explicit sexual acts?|graphic sex|sexual intercourse|oral sex|penetrat(?:es?|ing|ed) (?:her|him|you) sexually)\b/i.test(
          prose,
        )) ||
      (closedDoor &&
        /\b(?:fully (?:nude|naked)|strip(?:s|ped)? naked|having sex|have sex|has sex)\b/i.test(prose)) ||
      (!mature && /\b(?:exposed entrails|spilling entrails|graphic dismemberment)\b/i.test(prose))
    ) {
      safe = "The scene fades to black. What do you do next?"
      break
    }
  }
  // No prefix, choices or original effects survive a rejection. Only approved
  // replies return the original tagged text to the downstream game parser.
  onDelta?.(safe === modelText ? shown : safe)
  return safe
}
