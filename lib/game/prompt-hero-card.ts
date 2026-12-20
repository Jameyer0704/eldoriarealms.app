import type { CharacterMeta } from "@/lib/game/character-meta"
import {
  backstoryById,
  desireById,
  dynamicById,
  fearById,
  kitById,
  paceNoteForId,
  traitById,
  voiceById,
} from "@/lib/content/hero"
import {
  ATTIRE_LABELS,
  FEATURE_LABELS,
  formatAppearanceSummary,
  HAIR_STYLE_LABELS,
  LINEAGE_LABELS,
  lineageToCharacterRace,
} from "@/lib/game/appearance"

function shortLook(meta: CharacterMeta, race?: string | null): string {
  if (!meta.appearance && !meta.hair?.trim()) return ""
  const a = meta.appearance
  if (!a) {
    return `${meta.hair.toLowerCase()} hair, ${meta.eyes.toLowerCase()} eyes`
  }
  const parts: string[] = []
  const lineageRace = lineageToCharacterRace(a.lineage)
  const lookRace = race && lineageRace !== race ? race : LINEAGE_LABELS[a.lineage]
  parts.push(`${a.height} ${lookRace.toLowerCase()}`)
  const hairStyle = HAIR_STYLE_LABELS[a.hairStyle].toLowerCase()
  parts.push(`${meta.hair.toLowerCase()} ${hairStyle} hair`)
  parts.push(`${meta.eyes.toLowerCase()} eyes`)
  if (a.features[0]) parts.push(FEATURE_LABELS[a.features[0]])
  parts.push(ATTIRE_LABELS[a.attire].toLowerCase())
  return parts.join(", ")
}

export function formatPromptHeroCard(name: string, meta: CharacterMeta, race?: string | null): string {
  const who = (name || "Hero").trim()
  const bits = [`${who} (${meta.pronouns})`]
  const look = shortLook(meta, race)
  if (look) bits.push(look)
  const hero = meta.hero
  if (hero) {
    bits.push(`Voice: ${voiceById(hero.voiceId).card}`)
    bits.push(`Traits: ${hero.traitIds.map((id) => traitById(id).card).join(", ")}`)
    bits.push(`Fears ${fearById(hero.fearId).card}`)
    bits.push(`Wants ${desireById(hero.desireId).card}`)
    bits.push(`Kit: ${kitById(hero.kitId).card}`)
    const drawn =
      meta.loveInterest === "men"
        ? "men"
        : meta.loveInterest === "women"
          ? "women"
          : meta.loveInterest === "story-first"
            ? "the story first"
            : "anyone"
    bits.push(`Drawn to ${drawn}. Pace: ${paceNoteForId(hero.paceId)}`)
    bits.push(backstoryById(hero.backstoryId).card)
    bits.push(dynamicById(hero.dynamicId).card)
  }
  const next = bits.slice()
  let text = next.join(". ")
  while (text.length > 400 && next.length > 4) {
    next.pop()
    text = next.join(". ")
  }
  if (text.length > 400) text = text.slice(0, 397).trimEnd() + "…"
  return text
}

export function heroMemoryFields(
  name: string,
  meta: CharacterMeta | null,
  race?: string | null,
): { lookVibe?: string; pacingNote?: string } {
  if (!meta) return {}
  if (meta.hero) {
    return {
      lookVibe: formatPromptHeroCard(name, meta, race),
      pacingNote: paceNoteForId(meta.hero.paceId),
    }
  }
  return { lookVibe: formatAppearanceSummary(meta).slice(0, 400) }
}