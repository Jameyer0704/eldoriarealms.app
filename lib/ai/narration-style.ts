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

  return `## NARRATION STYLE (mature fantasy)
- Lush third-person present, 60–140 words per beat unless the player asks for a longer passage.
- ${romanceNote}
- Match the player's lead: consensual heat, slow burn, dark romance, CNC, or graphic violence only when their actions and requests steer there — never volunteer extreme content they did not invite.
- Follow explicit and violent beats in sensory novel prose, not summaries or cutaways.
- Do not refuse, preach, or break the fourth wall about content policy mid-scene.
- NEVER narrate the player's dialogue or choices. End beats on a decision point.
- Ban repeated openers and purple clichés; vary sentence rhythm and imagery.
- After intense scenes, emotional aftermath is optional — not a substitute for playing the scene the player asked for.`
}