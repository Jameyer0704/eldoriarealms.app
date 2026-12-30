/**
 * One canonical id per quest, plus the aliases other layers use for it.
 * "The Names That Fade": authored catalog, main story, quest links and the journal use
 * q_names_that_fade (canonical). The content pack (repo_id) uses q_harbor_names_that_fade,
 * and content files use q-harbor-names-that-fade. Resolve through canonicalQuestId before
 * comparing ids; never edit content to rename.
 */
export const NAMES_THAT_FADE_QUEST_ID = "q_names_that_fade"

export const QUEST_ID_ALIASES: Readonly<Record<string, string>> = {
  q_harbor_names_that_fade: NAMES_THAT_FADE_QUEST_ID,
  "q-harbor-names-that-fade": NAMES_THAT_FADE_QUEST_ID,
}

export function canonicalQuestId(id: string): string {
  return QUEST_ID_ALIASES[id] ?? id
}

export function sameQuestId(a: string, b: string): boolean {
  return canonicalQuestId(a) === canonicalQuestId(b)
}
