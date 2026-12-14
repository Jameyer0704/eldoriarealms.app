import { playLandingBySlug } from "@/lib/seo/play-landings"
import { worldRealmBySlug } from "@/lib/seo/world-realms"
import { lorePageBySlug, type LoreKind } from "@/lib/world/lore-pages"

export interface OgCardData {
  title: string
  subtitle: string
  badge: string
}

export const OG_TITLE_MAX = 72
export const OG_SUBTITLE_MAX = 140

const WORLD_FALLBACK: OgCardData = {
  title: "Eldoria",
  subtitle: "A free fantasy story where you are the hero. Make a choice. Roll the dice.",
  badge: "Living realms",
}

const PLAY_FALLBACK: OgCardData = {
  title: "Play Eldoria",
  subtitle: "A free fantasy story in your browser. Make a choice. Roll the dice.",
  badge: "Play free",
}

const LORE_BADGE: Record<LoreKind, string> = {
  mystery: "Mystery",
  region: "Realm",
  faction: "Faction",
  companion: "Companion",
}

const PLAY_BADGE: Record<string, string> = {
  "fantasy-romance": "Fantasy romance",
  "solo-rpg": "Solo RPG",
  "gothic-romance": "Gothic romance",
  "cozy-fantasy": "Cozy fantasy",
  "dark-fantasy": "Dark fantasy",
  "coop-rpg": "Co-op RPG",
  "ai-fantasy-rpg": "AI fantasy RPG",
  "ai-romance-adventure-game": "Romance adventure",
  "text-adventure-game-online": "Text adventure",
  "choose-your-own-adventure-romance": "CYOA romance",
  "ai-dungeon-alternative": "Browser RPG",
  "dnd-solo-campaign-ai": "Solo campaign",
  "fantasy-story-game-for-women": "Fantasy story",
  "cozy-fantasy-rpg-browser": "Cozy fantasy",
}

function clampLine(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim()
  if (flat.length <= max) return flat
  return `${flat.slice(0, max - 1).trimEnd()}…`
}

function slugKey(slug: string): string {
  return typeof slug === "string" ? slug.trim() : ""
}

export function getWorldOgCardData(slug: string): OgCardData {
  try {
    const key = slugKey(slug)
    if (!key) return WORLD_FALLBACK
    const realm = worldRealmBySlug(key)
    if (realm) {
      return {
        title: clampLine(realm.title, OG_TITLE_MAX) || WORLD_FALLBACK.title,
        subtitle: clampLine(realm.summary, OG_SUBTITLE_MAX) || WORLD_FALLBACK.subtitle,
        badge: "Realm",
      }
    }
    const lore = lorePageBySlug(key)
    if (!lore) return WORLD_FALLBACK
    return {
      title: clampLine(lore.title, OG_TITLE_MAX) || WORLD_FALLBACK.title,
      subtitle: clampLine(lore.summary, OG_SUBTITLE_MAX) || WORLD_FALLBACK.subtitle,
      badge: LORE_BADGE[lore.kind] ?? "Lore",
    }
  } catch {
    return WORLD_FALLBACK
  }
}

export function getPlayOgCardData(slug: string): OgCardData {
  try {
    const key = slugKey(slug)
    if (!key) return PLAY_FALLBACK
    const page = playLandingBySlug(key)
    if (!page) return PLAY_FALLBACK
    return {
      title: clampLine(page.heading, OG_TITLE_MAX) || PLAY_FALLBACK.title,
      subtitle: clampLine(page.lede, OG_SUBTITLE_MAX) || PLAY_FALLBACK.subtitle,
      badge: PLAY_BADGE[page.slug] ?? "Play",
    }
  } catch {
    return PLAY_FALLBACK
  }
}