export const CHARACTER_META_PREFIX = "__char_meta:"

export type LoveInterestPreference = "men" | "women" | "any" | "story-first"

export interface CharacterMeta {
  pronouns: string
  hair: string
  eyes: string
  style: string
  archetypeTitle: string
  loveInterest: LoveInterestPreference
}

export function encodeCharacterMeta(conditions: string[] | undefined, meta: CharacterMeta): string[] {
  const rest = (conditions ?? []).filter((entry) => !entry.startsWith(CHARACTER_META_PREFIX))
  return [...rest, `${CHARACTER_META_PREFIX}${JSON.stringify(meta)}`]
}

export function characterMetaFromConditions(conditions: string[] | undefined): CharacterMeta | null {
  if (!conditions?.length) return null
  const raw = conditions.find((entry) => entry.startsWith(CHARACTER_META_PREFIX))
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw.slice(CHARACTER_META_PREFIX.length)) as CharacterMeta
    return { ...parsed, loveInterest: parsed.loveInterest ?? "story-first" }
  } catch {
    return null
  }
}

export function visibleConditions(conditions: string[] | undefined): string[] {
  return (conditions ?? []).filter((entry) => !entry.startsWith(CHARACTER_META_PREFIX))
}

export function formatAppearanceForPrompt(meta: CharacterMeta): string {
  return `${meta.hair} hair, ${meta.eyes} eyes, ${meta.style.toLowerCase()} outfit vibe`
}

export function formatCharacterIdentityForPrompt(
  name: string,
  meta: CharacterMeta | null,
  archetypeLine?: string,
): string {
  const parts = [name]
  if (meta?.pronouns) parts.push(`(${meta.pronouns})`)
  if (meta) parts.push(formatAppearanceForPrompt(meta))
  if (archetypeLine) parts.push(archetypeLine)
  return parts.join(", ")
}