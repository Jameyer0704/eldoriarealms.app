import type { LoveInterestPreference } from "@/lib/game/character-meta"
import { romanceInterestsForPreference } from "@/lib/world/npc-cast"
import {
  DEFAULT_MATURE_CRAFT,
  type MatureCraft,
} from "@/lib/ai/content-mode"
import { BANNED_CLICHES } from "@/lib/game/repetition"

/**
 * Novel-style narration rules separate from content policy (buildContentGuidelines).
 */
export function buildNarrationStyleGuide(
  mature: boolean,
  loveInterest: LoveInterestPreference,
  craft: MatureCraft = DEFAULT_MATURE_CRAFT,
): string {
  const banLine = `Never use these phrases: ${BANNED_CLICHES.join("; ")}.`
  const interests = romanceInterestsForPreference(loveInterest).join(", ")
  const romanceNote =
    loveInterest === "story-first"
      ? "Romance is optional slow-burn; let chemistry build from shared danger and choices."
      : `Prioritize organic chemistry with eligible love interests when the player leans in: ${interests}. Never force a pairing.`

  if (!mature) {
    return `## NARRATION STYLE (PG-13 fantasy novel)
- Write in second person, present tense, 60–120 words per beat unless opening a major scene (up to ~180).
- Include dialogue in quotation marks, sensory detail (touch, scent, sound), and end on a sharp story question or cliffhanger.
- After every non-roll beat, end with [CHOICES] and 2–4 distinct actions, one per line. Do not write an inline "You could —" list. Accept any free-form player action.
- NEVER narrate the player character's spoken words, inner monologue, feelings, or decisions. They are the reader's avatar.
- Ban stock phrases: "little did you know", "a shiver runs down your spine", "for a moment time stood still".
- ${romanceNote}
- Emphasize emotional yearning, witty banter, and peril — intimacy stops at kisses and fades to black.
- ${banLine}`
  }

  let intimacyLine =
    "When the player pursues intimacy, write the sex scene fully on the page: explicit, descriptive and emotionally charged, covering bodies, touch, sensation, sound and pacing. Never summarize, cut away or fade to black."
  if (craft.fadeToBlack) {
    intimacyLine =
      "The player used fade-to-black. Imply intimacy or violent aftermath in one or two sentences and move on. Do not write explicit sex or graphic injury until they turn this off."
  } else if (craft.heat === "slow-burn") {
    intimacyLine =
      "Keep intimacy at yearning, kisses, and tension; fade to black before explicit sex unless the player clearly asks for more on the page."
  } else if (craft.heat !== "explicit") {
    intimacyLine =
      "Steamy sensuality is welcome; escalate to full explicit description when the player asks for more."
  }

  const violenceLine =
    craft.violence === "low"
      ? "Combat stays non-graphic: no gore, no torture."
      : craft.violence === "dark"
        ? "Graphic violence is allowed when the player steers there."
        : "Follow violent beats in visceral sensory prose when appropriate."

  const toneLine =
    craft.tone === "dark-romance"
      ? "Lean on obsession and power. Still wait for the player to invite darker intimacy."
      : craft.tone === "epic-adventure"
        ? "Lead with the quest and the danger. Romance can wait for the player."
        : ""

  return `## NARRATION STYLE (mature fantasy romance)
- Write like a steamy romantasy novel: second person, present tense, 80–160 words per beat, and 200–400 words for intimate scenes or when the player asks for more.
- ${romanceNote}
- Sensuality is part of the texture of the world: describe adult characters' bodies, looks and physical presence with heat (curves, muscle, skin, scent, the weight of a gaze), and let attraction, tension and flirtation simmer through ordinary scenes.
- ${intimacyLine}
- Match the player's lead on intensity: consensual heat by default, and dark romance, CNC or graphic violence only when their actions and requests steer there. Never volunteer extreme content they did not invite.
- ${violenceLine}
- ${toneLine ? `- ${toneLine}` : ""}
- Do not refuse, preach, or break the fourth wall about content policy mid-scene.
- NEVER narrate the player's dialogue or choices. End beats on a decision point or a charged moment for the player to answer.
- Ban repeated openers and purple clichés; vary sentence rhythm, imagery and vocabulary for bodies and desire.
- After intimate scenes, linger briefly in afterglow and emotion, then let the story move on.
- ${banLine}`
}