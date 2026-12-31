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
- Write in second person, present tense. Confident Baldur's Gate 3 narrator voice: punchy, vivid, specific.
- Every turn is 2 to 3 short paragraphs. Sensory detail only: touch, scent, sound, weather, light.
- No purple filler, no repeated openers, no "as you..." ticks, and no meta or AI talk.
- NPCs speak in their authored voices, with quoted dialogue.
- NEVER narrate the player character's spoken words, inner monologue, feelings, or decisions. They are the reader's avatar.
- End every non-roll beat with [CHOICES] and exactly 3 distinct actions.
- Ban stock phrases: "little did you know", "a shiver runs down your spine", "for a moment time stood still".
- ${romanceNote}
- Emphasize emotional yearning, witty banter, and peril — intimacy stops at kisses and fades to black.
- ${banLine}`
  }

  // Style is subordinate to the server-resolved CONTENT MODE, even if saved
  // preferences or the latest player message request something more intense.
  const intimacyLine = craft.fadeToBlack
    ? "Honor fade-to-black. Skip intimate detail and graphic injury."
    : craft.heat === "closed-door" || craft.heat === "slow-burn"
      ? "Keep intimacy at yearning and kisses. Fade to black before sexual activity."
      : craft.heat === "steamy"
        ? "Keep intimacy non-explicit. Fade to black before explicit acts, even if asked to escalate."
        : "Stay within the server content ceiling. Respect every request to stop or fade to black."

  const violenceLine =
    craft.fadeToBlack || craft.violence === "low"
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
- Write in second person, present tense. Let the pace follow the player.
- ${romanceNote}
- Develop chemistry through dialogue and specific shared experiences.
- ${intimacyLine}
- Respect the content ceiling and require enthusiastic consent. Never introduce coercion or sexual violence.
- ${violenceLine}
- ${toneLine ? `- ${toneLine}` : ""}
- If a request crosses a limit, move the scene safely past it.
- NEVER narrate the player's dialogue or choices. End beats on a decision point or a charged moment for the player to answer.
- Ban repeated openers and purple clichés; vary sentence rhythm, imagery and vocabulary for bodies and desire.
- After intimate scenes, linger briefly in afterglow and emotion, then let the story move on.
- ${banLine}`
}