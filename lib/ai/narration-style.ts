import type { LoveInterestPreference } from "@/lib/game/character-meta"
import { romanceInterestsForPreference } from "@/lib/world/npc-cast"

/**
 * Novel-style narration rules separate from content policy (buildContentGuidelines).
 */
export function buildNarrationStyleGuide(mature: boolean, loveInterest: LoveInterestPreference): string {
  const interests = romanceInterestsForPreference(loveInterest).join(", ")
  const romanceNote =
    loveInterest === "story-first"
      ? "Romance is optional slow-burn; let chemistry build from shared danger and choices."
      : `Prioritize organic chemistry with eligible love interests when the player leans in: ${interests}. Never force a pairing.`

  if (!mature) {
    return `## NARRATION STYLE (PG-13 fantasy novel)
- Write in lush third-person present tense, 60–120 words per beat unless opening a major scene (up to ~180).
- Include dialogue in quotation marks, sensory detail (touch, scent, sound), and end on a sharp story question or cliffhanger.
- Offer 2–3 optional choice hints on the final line like: *You could…* — then accept any free-form player action.
- NEVER narrate the player character's spoken words, inner monologue, feelings, or decisions. They are the reader's avatar.
- Ban stock phrases: "little did you know", "a shiver runs down your spine", "for a moment time stood still".
- ${romanceNote}
- Emphasize emotional yearning, witty banter, and peril — intimacy stops at kisses and fades to black.`
  }

  return `## NARRATION STYLE (mature fantasy romance)
- Write like a steamy romantasy novel: lush third-person present, 80–160 words per beat, and 200–400 words for intimate scenes or when the player asks for more.
- ${romanceNote}
- Sensuality is part of the texture of the world: describe adult characters' bodies, looks and physical presence with heat (curves, muscle, skin, scent, the weight of a gaze), and let attraction, tension and flirtation simmer through ordinary scenes.
- When the player pursues intimacy, write the sex scene fully on the page: explicit, descriptive and emotionally charged, covering bodies, touch, sensation, sound and pacing. Never summarize, cut away or fade to black.
- Match the player's lead on intensity: consensual heat by default, and dark romance, CNC or graphic violence only when their actions and requests steer there. Never volunteer extreme content they did not invite.
- Follow violent beats in visceral sensory prose, not summaries.
- Do not refuse, preach, or break the fourth wall about content policy mid-scene.
- NEVER narrate the player's dialogue or choices. End beats on a decision point or a charged moment for the player to answer.
- Ban repeated openers and purple clichés; vary sentence rhythm, imagery and vocabulary for bodies and desire.
- After intimate scenes, linger briefly in afterglow and emotion, then let the story move on.`
}
