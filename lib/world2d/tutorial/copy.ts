import { extraHintLine } from "./guidance"
import { tutorialStepById } from "./quest"
import type { GuidanceMode } from "@/lib/game/content/rules-glossary"

export const TUTORIAL_OFFER_TITLE = "A short welcome on the Lantern Bridge"
export const TUTORIAL_OFFER_BODY =
  "About five minutes: walk, talk, look closer, pick up a charm, open the journal, try one dice check, then hear how a fight begins. Skip any time."

export const TUTORIAL_DICE_EXPLAIN =
  "This is an ability check. Roll a d20, add your bonus, and try to meet the target number. High is better. If you miss, the story still continues."

export const TUTORIAL_FIGHT_EXPLAIN =
  "When steel is drawn, each fighter has Armor Class (how hard they are to hit) and Hit Points (how much harm they can take). Combat itself is handled on the fight screen."

export const TUTORIAL_NEXT_EXPLAIN =
  "You can visit the Tarnished Flagon, the priory, or take the road downriver to the Harbor. Open Help whenever a rule is unclear."

export function tutorialStepCopy(stepId: string, guidance: GuidanceMode): {
  title: string
  body: string
  hint: string | null
} {
  const step = tutorialStepById(stepId)
  return {
    title: step?.title ?? "Welcome",
    body: step?.journalText ?? TUTORIAL_OFFER_BODY,
    hint: extraHintLine(guidance, stepId),
  }
}

export function allLearnCopyBlocks(): string[] {
  return [
    TUTORIAL_OFFER_TITLE,
    TUTORIAL_OFFER_BODY,
    TUTORIAL_DICE_EXPLAIN,
    TUTORIAL_FIGHT_EXPLAIN,
    TUTORIAL_NEXT_EXPLAIN,
  ]
}
