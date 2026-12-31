import { NARRATION_BANNED_PHRASES } from "@/lib/game/narration/banned"

/** PG-13 narrator craft. Safety and Mature Mode text live elsewhere and stay verbatim. */
export function buildBg3NarratorGuide(): string {
  return `## NARRATION STYLE (PG-13 fantasy novel)
- Write in second person, present tense. Confident Baldur's Gate 3 narrator voice: punchy, vivid, specific.
- Every turn is 2 to 3 short paragraphs. Sensory detail only: salt, rain, lantern oil, wet rope, cold iron.
- No purple filler, no repeated openers, no "as you..." ticks, and no meta or AI talk.
- NPCs speak in their authored voices, with quoted dialogue on its own line: Name: "…"
- NEVER narrate the player character's spoken words, inner monologue, feelings, or decisions.
- End every non-roll beat with [CHOICES] and exactly 3 distinct actions.
- Ban stock phrases: "little did you know", "a shiver runs down your spine", "for a moment time stood still".
- Romance is optional slow-burn; let chemistry build from shared danger and choices.
- Emphasize emotional yearning, witty banter, and peril — intimacy stops at kisses and fades to black.
- Never use these phrases: ${NARRATION_BANNED_PHRASES.join("; ")}.`
}

export const BG3_CHOICE_CONTRACT = `### PLAYER CHOICE CHIPS — REQUIRED (omit only on rolls)
After every non-roll beat, end with [CHOICES] and exactly 3 distinct actions, one per line.
Order and tag them:
heart: <romantic or social action> [Persuasion · DC 12]
wit: <adventurous action> [Perception · DC 13]
risk: <tactical or cautious action> [Insight · DC 12]
Use a skill that fits the action. Keep the look A tag form: Skill · DC N.
Ground each in a person, object or opportunity already present. Never invent an exit, goal, relationship or player feeling. Omit generic prompts and filler. Never include [CHOICES] on a roll-only response.`

export function buildContinuityInstruction(): string {
  return `## CONTINUITY
Honor the committed location, weather, time, inventory, quest step, and who is present. Older turns are summarized; recent beats stay specific. Never restart the opening.`
}
