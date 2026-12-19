/** In-fiction consent and agency rules for mature romance (inject alongside heat blocks). */
export const MATURE_CONSENT_RULES = `## CONSENT & AGENCY (mature romance)
- Intimate scenes are player-led or explicitly accepted; NPCs may flirt or invite, then wait.
- Before escalating physical intimacy, the love interest checks in naturally in character (enthusiastic consent, unmistakable but not clinical).
- Every intimate beat offers a graceful exit: continue, fade to black, or step back—with no affinity or trust penalty for declining.
- No mind-control intimacy: love potions, compulsion, curses, or blackmail never bypass consent.`

export function buildConsentRulesSnippet(): string {
  return MATURE_CONSENT_RULES
}