import { splitChoicesFromDmText } from "@/lib/game/dm-choices"
import { ensureThreePathChoices, formatChoiceLine } from "@/lib/game/narration/choices"
import { checkNarrationTurn } from "@/lib/game/narration/postcheck"
import { repairNarrationAgainstFacts } from "@/lib/game/narration/repair"
import type {
  NarrationGenerator,
  NarrationTurnInput,
  NarrationTurnOutput,
} from "@/lib/game/narration/types"

function splitRaw(raw: string): { narration: string; choices: string[] } {
  return splitChoicesFromDmText(raw)
}

export function finalizeNarrationTurn(input: NarrationTurnInput): NarrationTurnOutput {
  const split = splitRaw(input.raw)
  const repaired = repairNarrationAgainstFacts(split.narration, input.facts, input.presentNpcs)
  const formatted = input.rollPending
    ? []
    : ensureThreePathChoices(split.choices, input.facts, input.presentNpcs)
  const choices = formatted.map(formatChoiceLine)
  const check = checkNarrationTurn({
    narration: repaired.narration,
    choices,
    facts: input.facts,
    previousNarration: input.previousNarration,
    present: input.presentNpcs,
    rollPending: input.rollPending,
  })
  return {
    narration: repaired.narration,
    choices,
    formattedChoices: formatted,
    check,
    repaired: repaired.repaired,
    regenerated: false,
  }
}

export async function runNarrationTurn(
  input: NarrationTurnInput & { generate?: NarrationGenerator; prompt?: string },
): Promise<NarrationTurnOutput> {
  let current = finalizeNarrationTurn(input)
  if (current.check.ok || !input.generate) return current
  const prompt =
    input.prompt ??
    `Rewrite this beat so it matches the committed facts and the 2-3 paragraph narrator contract.\n${input.raw}`
  const regeneratedRaw = await input.generate(prompt)
  current = finalizeNarrationTurn({ ...input, raw: regeneratedRaw })
  return { ...current, regenerated: true }
}
