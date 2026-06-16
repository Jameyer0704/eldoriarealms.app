/**
 * Prompt-injection hardening for player-sourced text embedded in DM prompts.
 *
 * Threat model: players control character_name, location strings, session
 * names, and the free-text action. The DM protocol is driven by bracket tags
 * ([XP_GAINED: …]) and 🎲 ROLL: lines, so player text must never be able to
 * smuggle those, and field values must not be able to open new prompt
 * sections.
 */

/**
 * Sanitize a short player-controlled field (names, locations, titles):
 * strips bracket-tag syntax, protocol keywords, newlines, and caps length.
 */
export function sanitizeField(value: string | null | undefined, maxLength = 60): string {
  if (!value) return ""
  return value
    .replace(/[\[\]{}<>]/g, "") // no tag/markup syntax
    .replace(/[\r\n]+/g, " ") // single line — cannot open new prompt sections
    .replace(/🎲/gu, "")
    .replace(/\bROLL:/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, maxLength)
}

/**
 * Sanitize the free-text player action. Multi-line is allowed, but mechanical
 * tag syntax and roll-request lines are stripped so a hostile player cannot
 * forge [DAMAGE]/[XP_GAINED]/[DEATH_SAVE]/dice-protocol fragments that the DM
 * might echo back (the parser applies tags from DM output).
 */
export function sanitizePlayerAction(action: string, maxLength = 2000): string {
  return action
    .replace(/\[\s*[A-Z_]+\s*:[^\]]*\]/g, "") // [TAG: …]
    .replace(/\[\s*[A-Z_]+\s*\]/g, "") // [TAG]
    .replace(/🎲/gu, "")
    .replace(/^\s*ROLL:.*$/gim, "")
    .trim()
    .slice(0, maxLength)
}
